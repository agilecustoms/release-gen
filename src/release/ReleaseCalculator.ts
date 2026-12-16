import semver from 'semver'
import { type PluginSpec, ReleaseError, type ReleaseOptions, type ReleaseResult, type ReleaseType } from '../model.js'
import type { GitClient } from '../service/GitClient.js'
import { expandBranches, findBranchSpec, normalizeBranches, type RemoteBranch } from './Branches.js'
import { CommitParser } from './CommitParser.js'
import { generateNotes } from './NotesGenerator.js'
import { analyzeCommit, filterReverted, higherReleaseType } from './ReleaseAnalyzer.js'
import { loadReleaseConfig } from './ReleaseConfig.js'
import { getReferenceActions, parseRepositoryUrl, toAuthUrl } from './RepositoryUrl.js'
import { hasOneVersionPlaceholder, makeTag, parseTagNotes, parseTags } from './Tags.js'
import { findLastRelease, nextVersion } from './VersionCalculator.js'

/** Next version and release notes from the commits since the last release tag, like semantic-release in dry run */
export class ReleaseCalculator {
  constructor(private readonly git: GitClient) {}

  public async run(options: ReleaseOptions, currentBranch: string): Promise<ReleaseResult> {
    const overrides = {
      branches: options.branches === undefined ? undefined : [options.branches].flat(),
      tagFormat: options.tagFormat,
      plugins: options.plugins as PluginSpec[] | undefined
    }
    const originUrl = await this.git.getOriginUrl()
    const config = await loadReleaseConfig(options.cwd, overrides, originUrl)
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
      const commitType = analyzeCommit(commit, config.releaseRules)
      console.log(`Analyzing commit: ${commit.message}\n${commitType ? `The release type for the commit is ${commitType}` : 'The commit should not trigger a release'}`)
      type = higherReleaseType(type, commitType)
    }
    console.log(`Analysis of ${commits.length} commits complete: ${type || 'no'} release`)
    if (!type) {
      return false
    }

    const version = nextVersion(branch, lastRelease, type)
    if (branch.type !== 'prerelease' && !semver.satisfies(version, branch.range!)) {
      throw new ReleaseError(`The release ${version} on branch ${branch.name} cannot be published as it is out of range ${branch.range}`)
    }
    const gitTag = makeTag(config.tagFormat, version)
    console.log(`The next release version is ${version}`)
    const notes = generateNotes(parsed, {
      version,
      previousTag: lastRelease?.gitTag,
      currentTag: gitTag,
      location,
      linkCompare: config.linkCompare,
      linkReferences: config.linkReferences
    }, config.commitTypes)
    return { version, gitTag, notes, channel: branch.channel ?? null, branch: branchSpec }
  }

  private async checkTagFormat(tagFormat: string): Promise<void> {
    const valid = hasOneVersionPlaceholder(tagFormat) && await this.git.isValidTagName(makeTag(tagFormat, '0.0.0'))
    if (!valid) {
      throw new ReleaseError('Invalid tag format (tag-format input or tagFormat in .releaserc.json)')
    }
  }
}
