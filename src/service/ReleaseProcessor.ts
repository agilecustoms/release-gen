import fs from 'node:fs/promises'
import semver from 'semver'
import { toJson } from '../config/ConfigFile.js'
import { loadConfig, type RepositoryConfig } from '../config/ConfigLoader.js'
import { type BranchObject, type ReleaseDetails, ReleaseError, type ReleaseOptions, type ReleaseResult, type ReleaseType } from '../model.js'
import { expandPlaceholders, findBranchSpec } from '../release/Branches.js'
import type { ReleaseCalculator } from '../release/ReleaseCalculator.js'
import type { ChangelogGenerator } from './ChangelogGenerator.js'
import type { GitClient } from './GitClient.js'

const MAINTENANCE_BRANCH = /\d+\.x\.x/
const MINOR_MAINTENANCE_BRANCH = /\d+\.\d+\.x/
const VERSION_BUMP_TYPES: Record<string, ReleaseType> = { 'default-minor': 'minor', 'default-patch': 'patch' }
const VERSION_BUMP_OPTIONS = Object.keys(VERSION_BUMP_TYPES)

export class ReleaseProcessor {
  constructor(
    private readonly releaseCalculator: ReleaseCalculator,
    private readonly changelogGenerator: ChangelogGenerator,
    private readonly gitClient: GitClient
  ) {}

  public async process(options: ReleaseOptions): Promise<ReleaseDetails> {
    this.validateInputs(options)

    const currentBranch = await this.gitClient.getCurrentBranch().catch((err: unknown) => {
      if (String((err as { stderr?: string }).stderr).includes('not a git repository')) {
        throw new ReleaseError(`${options.cwd} is not a git repository: run actions/checkout before agilecustoms/release`, err)
      }
      throw err
    })
    const originUrl = await this.gitClient.getOriginUrl()
    const config = await loadConfig(options.cwd, options.config, originUrl)

    if (options.devRelease) {
      return this.devRelease(config)
    }
    if (currentBranch === 'HEAD') {
      throw new ReleaseError('The workflow runs on a tag or a commit (detached HEAD), a release needs a release branch (see key branches of the configuration)')
    }
    if (options.version) {
      return this.explicitVersion(options, config, currentBranch)
    }

    // version-bump: the release type when no commit calls for a release, such a release has no notes
    const defaultType = options.versionBump ? VERSION_BUMP_TYPES[options.versionBump] : undefined
    const result: ReleaseResult = await this.releaseCalculator.run(config, currentBranch, defaultType)
    if (!result) {
      throw new ReleaseError('Unable to generate new version, please check PR commits\' messages (or aggregated message if used sqush commits)')
    }

    let notesTmpFile = options.notesTmpFile
    const notes = result.notes || undefined
    if (!notes && !defaultType) {
      throw new ReleaseError('No release notes found in the next release. This is unexpected')
    }

    if (options.dryRun) {
      console.log(`Dry run: release ${result.version} from branch ${result.branch.name}, release notes:\n${notes ?? ''}`)
      notesTmpFile = ''
    } else if (notes) {
      if (config.changelog) {
        await this.changelogGenerator.generate(config.changelog.file, notes, config.changelog.title || undefined)
      }

      await fs.writeFile(notesTmpFile, notes, 'utf8')
    } else {
      notesTmpFile = ''
    }

    const branch = result.branch
    const channel = this.channelOf(branch)

    // tags are the version and floating versions (1.2.3 -> 1.2, 1) plus the channel, bare (no tag format):
    // they name artifacts (S3 path, Docker image tag). gitTags are the same with the tag format applied (v1.2.3)
    const version = result.version
    const tags = [version]
    if (config.floatingTags) {
      this.addFloatingVersions(tags, version, branch)
    }
    const gitTags = tags.map(this.gitTagFormatter(version, result.gitTag))
    if (config.floatingTags) {
      this.addChannel(tags, gitTags, branch, channel)
    }

    return {
      changelogFile: config.changelog ? config.changelog.file : '',
      config: toJson(config),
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
  }

  /** Dev-release: the caller takes the version from the branch, only the configuration is returned (any branch) */
  private devRelease(config: RepositoryConfig): ReleaseDetails {
    return {
      changelogFile: '',
      channel: '',
      config: toJson(config),
      gitTags: [],
      notesTmpFile: '',
      prerelease: false,
      tags: [],
      version: ''
    }
  }

  /**
   * Explicit version: no commits are analyzed, but the branch must be one of `branches`,
   * its channel and floating versions follow the same rules as a generated release
   */
  private explicitVersion(options: ReleaseOptions, config: RepositoryConfig, currentBranch: string): ReleaseDetails {
    const branch = expandPlaceholders(findBranchSpec(config.branches, currentBranch))
    const channel = this.channelOf(branch)

    // tolerate 'v' prefix in explicit version (v1.2.3 -> 1.2.3): version is bare, tag format adds 'v' to git tags
    const version = options.version!.replace(/^v(?=\d)/, '')
    const tags = [version]
    // a prerelease (1.2.3-beta.1) has no floating versions, same as on a prerelease branch: only the channel moves
    if (config.floatingTags && !branch.prerelease && !semver.prerelease(version)) {
      // not necessarily a semantic version (2025.08.13, 2.1): every dot-prefix floats
      let tag = version
      for (let lastDotIndex; (lastDotIndex = tag.lastIndexOf('.')) !== -1;) {
        tag = tag.slice(0, lastDotIndex)
        tags.push(tag)
      }
      if (MINOR_MAINTENANCE_BRANCH.test(branch.range || branch.name)) {
        tags.pop() // 1.2.x releases 1.2.4 and 1.2, never 1
      }
    }
    const gitTags = tags.map(v => config.tagFormat.replace('${version}', v))
    if (config.floatingTags) {
      this.addChannel(tags, gitTags, branch, channel)
    }

    return {
      changelogFile: config.changelog ? config.changelog.file : '',
      config: toJson(config),
      channel,
      gitTags,
      notesTmpFile: '',
      prerelease: Boolean(branch.prerelease),
      tags,
      version
    }
  }

  /** The channel of a branch: as configured, else the branch name of a prerelease or maintenance branch, else latest */
  private channelOf(branch: BranchObject): string {
    if (branch.channel && branch.channel.trim() !== '') {
      return branch.channel
    }
    const name = branch.name
    const maintenance = branch.range || MINOR_MAINTENANCE_BRANCH.test(name) || MAINTENANCE_BRANCH.test(name)
    return branch.prerelease || maintenance ? branch.name : 'latest'
  }

  /**
   * The channel as a tag: a git tag unless it equals the branch name, an artifact tag when configured
   * or when it is the default `latest`. `channel: false` disables both
   */
  private addChannel(tags: string[], gitTags: string[], branch: BranchObject, channel: string): void {
    if ((branch.channel || branch.channel === undefined) && channel !== branch.name) {
      gitTags.push(channel)
    }
    if (branch.channel || (branch.channel === undefined && channel === 'latest')) {
      tags.push(channel)
    }
  }

  /**
   * The release has both version (1.2.3) and gitTag (v1.2.3) - the version with tag format applied,
   * inferred from gitTag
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
