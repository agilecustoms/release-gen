import fs from 'node:fs/promises'
import type { BranchObject, Config, Options } from 'semantic-release'
import { type ReleaseDetails, ReleaseError, type ReleaseOptions, type SemanticReleaseResult } from '../model.js'
import type { ChangelogGenerator } from './ChangelogGenerator.js'
import type { GitClient } from './GitClient.js'
import type { SemanticReleaseAdapter } from './SemanticReleaseAdapter.js'

const MAINTENANCE_BRANCH = /\d+\.x\.x/
const MINOR_MAINTENANCE_BRANCH = /\d+\.\d+\.x/
const VERSION_BUMP_OPTIONS = ['default-minor', 'default-patch']
const DEFAULT_TAG_FORMAT = 'v${version}' // same as semantic-release default

export class ReleaseProcessor {
  constructor(
    private readonly semanticReleaseAdapter: SemanticReleaseAdapter,
    private readonly changelogGenerator: ChangelogGenerator,
    private readonly gitClient: GitClient
  ) {}

  public async process(options: ReleaseOptions): Promise<ReleaseDetails> {
    this.validateInputs(options)

    const currentBranch = await this.gitClient.getCurrentBranch(options.cwd)

    if (options.version) {
      return this.explicitVersion(options, currentBranch)
    }

    let result: SemanticReleaseResult
    try {
      result = await this.semanticRelease(options, currentBranch)
    } catch (e) {
      this.handleSemanticReleaseError(e)
      throw e
    }

    let notesTmpFile = options.notesTmpFile
    let notes: string | undefined = undefined
    if (result) {
      notes = result.nextRelease.notes
      if (!result.nextRelease.notes) {
        throw new ReleaseError('No release notes found in the next release. This is unexpected')
      }
    } else { // if no semantic commits that increase version, then semantic-release returns empty result (no error!)
      if (!options.versionBump) {
        throw new ReleaseError('Unable to generate new version, please check PR commits\' messages (or aggregated message if used sqush commits)')
      }

      const commitType = options.versionBump === 'default-minor' ? 'feat' : 'fix'
      await this.gitClient.commit(commitType) // not in 'try': if it fails, there is no commit to revert
      try {
        result = await this.semanticRelease(options, currentBranch)
        if (!result) {
          throw new ReleaseError('Unable to generate new version even with "version-bump", could be present that doesn\'t respect feat: prefix')
        }
      } finally {
        await this.gitClient.revert()
      }
    }

    if (notes) {
      if (options.changelogFile) {
        await this.changelogGenerator.generate(options.changelogFile, notes, options.changelogTitle)
      }

      await fs.writeFile(notesTmpFile, notes, 'utf8')
    } else {
      notesTmpFile = ''
    }

    const branch = result.branch
    // if a channel has ${name} placeholder, the result.nextRelease.channel has processed value, so use it
    if (branch.channel && result.nextRelease.channel) {
      branch.channel = result.nextRelease.channel
    }
    // first, infer the channel. It is used later to determine tags, gitTags and also as separate output for 'git notes'
    // special rules apply for prerelease
    let channel = branch.channel
    if (!channel || channel.trim() === '') {
      const maintenance = branch.range
        || MINOR_MAINTENANCE_BRANCH.test(branch.name) || MAINTENANCE_BRANCH.test(branch.name)
      channel = branch.prerelease || maintenance ? branch.name : 'latest'
    }

    // second: infer tags - the version and floating versions (1.2.3 -> 1.2, 1) plus a channel from a prev step
    // version and tags are bare (no tag format) as they are used for artifacts: S3 path, Docker image tag, etc.
    // gitTags are the same, but with tag format applied (v1.2.3, v1.2, v1), plus channel (if differs from branch name)
    const version = result.nextRelease.version
    const toGitTag = this.gitTagFormatter(version, result.nextRelease.gitTag)
    const tags = [version]
    if (options.floatingTags) {
      this.addFloatingVersions(tags, version, branch)
    }
    const gitTags = tags.map(toGitTag)
    if (options.floatingTags) {
      if ((branch.channel || branch.channel === undefined) && channel !== branch.name) {
        gitTags.push(channel)
      }

      // lastly, determine the tags
      if (branch.channel || (branch.channel === undefined && channel === 'latest')) {
        tags.push(channel)
      }
    }

    return {
      channel,
      gitTags,
      notesTmpFile,
      prerelease: Boolean(branch.prerelease),
      tags,
      version
    }
  }

  private validateInputs(options: ReleaseOptions): void {
    if (options.versionBump && !VERSION_BUMP_OPTIONS.includes(options.versionBump)) {
      throw new ReleaseError(`Invalid version-bump option: ${options.versionBump}. Valid options are: ${VERSION_BUMP_OPTIONS.join(', ')}`)
    }

    if (options.releaseBranches) {
      let branches
      try {
        branches = JSON.parse(options.releaseBranches as string)
      } catch (cause) {
        throw new ReleaseError(`Failed to parse releaseBranches: ${options.releaseBranches}`, { cause })
      }
      if (!Array.isArray(branches)) {
        branches = [branches]
      }
      for (const spec of branches) {
        if (typeof spec === 'string') {
          if (spec.trim() === '') {
            throw new ReleaseError('Release branch can not be empty string')
          }
        } else if (typeof spec === 'object') {
          const name = spec['name']
          if (name === undefined) {
            throw new ReleaseError('Release branch name is required: ' + JSON.stringify(spec))
          }
          if (typeof name !== 'string') {
            throw new ReleaseError('Release branch name must be string: ' + JSON.stringify(spec))
          }
          if (name.trim() === '') {
            throw new ReleaseError('Release branch name must not be empty: ' + JSON.stringify(spec))
          }
        } else {
          throw new ReleaseError('Unsupported release branch type ' + typeof spec)
        }
      }
      options.branches = branches
    }

    if (options.releasePlugins) {
      let plugins
      try {
        plugins = JSON.parse(options.releasePlugins)
      } catch (cause) {
        throw new ReleaseError(`Failed to parse releasePlugins: ${options.releasePlugins}`, { cause })
      }
      options.plugins = plugins
    }
  }

  private explicitVersion(options: ReleaseOptions, currentBranch: string): ReleaseDetails {
    let channel = options.releaseChannel
    if (channel === false) {
      channel = currentBranch
    } else if (!channel) {
      channel = 'latest'
    }

    // tolerate 'v' prefix in explicit version (v1.2.3 -> 1.2.3): version is bare, tag format adds 'v' to git tags
    const version = options.version!.replace(/^v(?=\d)/, '')
    const tagFormat = options.tagFormat || DEFAULT_TAG_FORMAT
    const toGitTag = (v: string): string => tagFormat.replace('${version}', v)
    const tags = [version]
    if (options.floatingTags) {
      let tag = version
      for (let lastDotIndex; (lastDotIndex = tag.lastIndexOf('.')) !== -1;) {
        tag = tag.slice(0, lastDotIndex)
        tags.push(tag)
      }
    }
    const gitTags = tags.map(toGitTag)
    if (options.floatingTags && options.releaseChannel !== false) {
      tags.push(channel)
      if (channel !== currentBranch) {
        gitTags.push(channel)
      }
    }

    return {
      channel,
      gitTags,
      notesTmpFile: '',
      prerelease: false,
      tags,
      version
    }
  }

  private handleSemanticReleaseError(e: unknown): void {
    if (!(e instanceof Error)) {
      return
    }
    // weirdly but error EINVALIDTAGFORMAT has no code, so had to sniff by message
    if (e.message.includes('Invalid `tagFormat` option')) {
      throw new ReleaseError('Invalid tag format (tag-format input or tagFormat in .releaserc.json)')
    }
  }

  private async semanticRelease(options: ReleaseOptions, currentBranch: string): Promise<SemanticReleaseResult> {
    const opts: Options = {
      dryRun: true
    }
    opts['currentBranch'] = currentBranch
    if (options.tagFormat) {
      opts.tagFormat = options.tagFormat
    }
    if (options.branches) {
      opts.branches = options.branches
    }
    if (options.plugins) {
      opts.plugins = options.plugins
    }

    const config: Config = {
      cwd: options.cwd
    }

    return await this.semanticReleaseAdapter.run(opts, config)
  }

  /**
   * semantic-release returns both version (1.2.3) and gitTag (v1.2.3) - the version with tag format applied.
   * Tag format may come from input or .releaserc.json, so infer it from gitTag rather than from options
   */
  private gitTagFormatter(version: string, gitTag: string): (v: string) => string {
    const index = gitTag.indexOf(version)
    if (index === -1) {
      throw new ReleaseError(`Git tag "${gitTag}" does not contain version "${version}". This is unexpected`)
    }
    const prefix = gitTag.slice(0, index)
    const suffix = gitTag.slice(index + version.length)
    return (v: string): string => prefix + v + suffix
  }

  private addFloatingVersions(tags: string[], version: string, branch: BranchObject): void {
    if (!branch.prerelease) {
      const minor = version.slice(0, version.lastIndexOf('.'))
      tags.push(minor)
      const range = branch.range || branch.name
      const minorMaintenance = MINOR_MAINTENANCE_BRANCH.test(range)
      if (!minorMaintenance) {
        const major = minor.slice(0, minor.lastIndexOf('.'))
        tags.push(major)
      }
    }
  }
}
