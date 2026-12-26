import semver from 'semver'
import type { RepositoryConfig } from '../config/ConfigLoader.js'
import { ReleaseError, type ReleaseResult, type ReleaseType } from '../model.js'
import type { GitClient } from '../service/GitClient.js'
import { expandBranches, findBranchSpec, normalizeBranches, type RemoteBranch } from './Branches.js'
import { CommitParser } from './CommitParser.js'
import { generateNotes } from './NotesGenerator.js'
import { analyzeCommit, filterReverted, higherReleaseType } from './ReleaseAnalyzer.js'
import { getReferenceActions, parseRepositoryUrl, toAuthUrl } from './RepositoryUrl.js'
import { hasOneVersionPlaceholder, isVersionTag, makeTag, parseTagNotes, parseTags } from './Tags.js'
import { findLastRelease, nextVersion } from './VersionCalculator.js'

/** Next version and release notes from the commits since the last release tag, like semantic-release in dry run */
export class ReleaseCalculator {
  constructor(private readonly git: GitClient) {}

  /**
   * `defaultType` (version-bump) is the release type when no commit calls for a release:
   * then the release has no notes (empty string)
   */
  public async run(config: RepositoryConfig, currentBranch: string, defaultType?: ReleaseType): Promise<ReleaseResult> {
    await this.checkTagFormat(config.tagFormat)
    findBranchSpec(config.branches, currentBranch) // fails early with a clear message for a non-release branch

    const repositoryUrl = toAuthUrl(config.repositoryUrl, process.env)
    const remoteBranches = await this.git.getRemoteBranches(repositoryUrl)
    const branches = expandBranches(config.branches, remoteBranches)
    const branchSpec = branches.find(b => b.name === currentBranch)
    if (!branchSpec) {
      throw new ReleaseError(`Branch "${currentBranch}" not found on the remote ${config.repositoryUrl}`)
    }
    for (const branch of branches) {
      await this.git.fetchBranch(repositoryUrl, branch.name, currentBranch)
    }
    await this.git.fetchNotes(repositoryUrl)
    const channelsByTag = parseTagNotes(await this.git.getTagNoteLines())
    const withTags: RemoteBranch[] = []
    for (const branch of branches) {
      const tags = parseTags(await this.git.getTags(branch.name), config.tagFormat, channelsByTag)
      withTags.push({ ...branch, tags })
    }
    const branch = normalizeBranches(withTags).find(b => b.name === currentBranch)!
    // the release action moves the channel tag to each release: it would take a release tag away from its version
    if (branch.channel && isVersionTag(branch.channel, config.tagFormat)) {
      throw new ReleaseError(`The channel "${branch.channel}" of branch ${branch.name} is a version tag`
        + ` (tag-format ${config.tagFormat}), the channel tag would move it: rename the channel (key branches of the configuration)`)
    }

    const lastRelease = findLastRelease(branch)
    if (lastRelease) {
      console.log(`Found git tag ${lastRelease.gitTag} associated with version ${lastRelease.version} on branch ${branch.name}`)
    } else {
      console.log(`No git tag version found on branch ${branch.name}`)
    }
    const commits = await this.git.getCommits(lastRelease?.gitTag)
    console.log(`Found ${commits.length} commits since last release`)

    const location = parseRepositoryUrl(config.repositoryUrl)
    const parser = new CommitParser(getReferenceActions(location.hostname))
    const parsed = filterReverted(commits.filter(commit => commit.message !== '').map(commit => parser.parse(commit)))
    let type: ReleaseType | null = null
    for (const commit of parsed) {
      const commitRelease = analyzeCommit(commit, config)
      console.log(`Analyzing commit: ${commit.message}\n${commitRelease ? `The release type for the commit is ${commitRelease}` : 'The commit should not trigger a release'}`)
      type = higherReleaseType(type, commitRelease)
    }
    console.log(`Analysis of ${commits.length} commits complete: ${type || 'no'} release`)
    const bumped = !type && defaultType !== undefined
    if (bumped) {
      console.log(`No commit calls for a release, version-bump: ${defaultType} release`)
      type = defaultType
    }
    if (!type) {
      return false
    }

    const version = nextVersion(branch, lastRelease, type)
    if (branch.type !== 'prerelease' && !semver.satisfies(version, branch.range!)) {
      throw new ReleaseError(`The release ${version} on branch ${branch.name} cannot be published as it is out of range ${branch.range}`)
    }
    const gitTag = makeTag(config.tagFormat, version)
    console.log(`The next release version is ${version}`)
    await this.checkNotReleased(gitTag)
    const context = { version, previousTag: lastRelease?.gitTag, currentTag: gitTag, location }
    const notes = bumped ? '' : generateNotes(parsed, context, config.types)
    return { version, gitTag, notes, channel: branch.channel ?? null, branch: branchSpec }
  }

  /**
   * The version tag can exist out of the branch history: a prerelease branch whose channel changed
   * (`beta.1` again), a tag pushed by hand. Without this check the release would publish artifacts over it
   */
  private async checkNotReleased(gitTag: string): Promise<void> {
    const commit = await this.git.getTagCommit(gitTag)
    if (commit) {
      throw new ReleaseError(`Git tag ${gitTag} already exists (commit ${commit.slice(0, 7)}), it is not in the history of this branch or its channel. `
        + 'Was the channel of the branch changed w/o changing prerelease? Nothing was released')
    }
  }

  private async checkTagFormat(tagFormat: string): Promise<void> {
    const valid = hasOneVersionPlaceholder(tagFormat) && await this.git.isValidTagName(makeTag(tagFormat, '0.0.0'))
    if (!valid) {
      throw new ReleaseError('Invalid tag format (key tag-format of the configuration)')
    }
  }
}
