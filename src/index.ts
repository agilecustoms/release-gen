import * as process from 'node:process'
import * as core from '@actions/core'
import { type ReleaseDetails, ReleaseError, type ReleaseOptions, VALID_VERSION_BUMPS, type VersionBump } from './model.js'
import { ReleaseCalculator } from './release/ReleaseCalculator.js'
import { ChangelogGenerator } from './service/ChangelogGenerator.js'
import { GitClient } from './service/GitClient.js'
import { ReleaseProcessor } from './service/ReleaseProcessor.js'

console.log('Node version: ' + process.version)

function getInput(name: string): string {
  return core.getInput(name, { required: false })
}
// an empty input is not set: the value comes from .release.yml, the config input or the built-in default
const changelogFileInput = getInput('changelog_file')
const changelogFile: string | false | undefined = changelogFileInput === 'false' ? false : changelogFileInput || undefined
const changelogTitle: string | undefined = getInput('changelog_title') || undefined
const config: string = getInput('config')
const dryRun: boolean = getInput('dry_run') === 'true'
const floatingTagsInput = getInput('floating_tags')
const floatingTags: boolean | undefined = floatingTagsInput === '' ? undefined : floatingTagsInput !== 'false'
const notesTmpFile: string = getInput('notes_tmp_file')
const releaseBranches: string = getInput('release_branches')
const releaseChannel: string | false = getInput('release_channel') === 'false' ? false : getInput('release_channel')
const releasePlugins: string = getInput('release_plugins')
const tagFormat: string = getInput('tag_format')
const version: string = getInput('version')
const versionBump = getInput('version_bump') as VersionBump
if (!VALID_VERSION_BUMPS.includes(versionBump)) {
  core.setFailed(`Invalid version-bump value: "${versionBump}"`)
  process.exit(1)
}

// cwd is /home/runner/work/_actions/agilecustoms/release-gen/main/dist
// need to be '/home/runner/work/{repo}/{repo}', like '/home/runner/work/release/release'
const cwd = process.env.GITHUB_WORKSPACE!

const options: ReleaseOptions = {
  changelogFile,
  changelogTitle,
  config,
  cwd,
  dryRun,
  floatingTags,
  notesTmpFile,
  releaseBranches,
  releaseChannel,
  releasePlugins,
  tagFormat,
  version,
  versionBump
}

const gitClient = new GitClient(cwd)
const releaseCalculator = new ReleaseCalculator(gitClient)
const changelogGenerator = new ChangelogGenerator()
const releaseProcessor = new ReleaseProcessor(releaseCalculator, changelogGenerator, gitClient)

let result: false | ReleaseDetails
try {
  result = await releaseProcessor.process(options)
} catch (e) {
  if (e instanceof ReleaseError) {
    const message = (e as Error).message
    core.setFailed(message)
  } else {
    console.error('An unexpected error occurred during the release process: ', e)
    core.setFailed('An unexpected error occurred during the release process. Please check the logs for more details')
  }
  process.exit(1)
}

core.setOutput('channel', result.channel) // the empty string is not printed, so no need to || ''
core.setOutput('git_tags', result.gitTags.join(' '))
core.setOutput('notes_tmp_file', result.notesTmpFile)
core.setOutput('prerelease', result.prerelease)
core.setOutput('tags', result.tags.join(' '))
core.setOutput('version', result.version)
