import fs from 'node:fs'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Mock } from 'vitest'
import type { BranchObject, ReleaseDetails, ReleaseOptions } from '../../src/model.js'
import { ReleaseCalculator } from '../../src/release/ReleaseCalculator.js'
import { ChangelogGenerator } from '../../src/service/ChangelogGenerator.js'
import { GitClient } from '../../src/service/GitClient.js'
import { ReleaseProcessor } from '../../src/service/ReleaseProcessor.js'

const releaseCalculator = {
  run: vi.fn()
} as ReleaseCalculator & { run: Mock }

const changelogGenerator = {
  generate: vi.fn()
} as ChangelogGenerator & { generate: Mock }

const gitClient = {
  getCurrentBranch: vi.fn(),
  getOriginUrl: vi.fn()
} as GitClient & { getCurrentBranch: Mock, getOriginUrl: Mock }

// keys of the configuration as options for brevity, passed to the processor in the config input
type TestOptions = ReleaseOptions & {
  changelogFile?: string | false
  changelogTitle?: string
  floatingTags?: boolean
  tagFormat?: string
}

function toReleaseOptions(testOptions: TestOptions): ReleaseOptions {
  const { changelogFile, changelogTitle, floatingTags, tagFormat, ...options } = testOptions
  const keys = options.config ? [options.config.trimEnd()] : []
  if (changelogFile === false) {
    keys.push('changelog: false')
  } else if (changelogFile || changelogTitle) {
    keys.push(`changelog: ${JSON.stringify({ file: changelogFile, title: changelogTitle })}`)
  }
  if (floatingTags !== undefined) {
    keys.push(`floating-tags: ${floatingTags}`)
  }
  if (tagFormat) {
    keys.push(`tag-format: ${JSON.stringify(tagFormat)}`)
  }
  return { ...options, config: keys.join('\n') }
}

const OPTIONS: TestOptions = {
  changelogFile: false,
  cwd: '/nonexistent',
  notesTmpFile: '/tmp/release-gen-notes'
}

type Result = ReleaseDetails & { notes: string }

describe('ReleaseProcessor', () => {
  const processor = new ReleaseProcessor(releaseCalculator, changelogGenerator, gitClient)
  async function process(testOptions: TestOptions = OPTIONS): Promise<Result> {
    const notesTmpFile = `/tmp/release-gen-notes-${Math.random().toString(36).slice(2)}`
    const options = toReleaseOptions({ ...testOptions, notesTmpFile })
    try {
      const res = await processor.process(options)
      const notes = fs.existsSync(notesTmpFile) ? fs.readFileSync(notesTmpFile).toString() : ''
      return { ...res, notes }
    } finally {
      if (fs.existsSync(notesTmpFile)) {
        fs.rmSync(notesTmpFile)
      }
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    gitClient.getCurrentBranch.mockResolvedValue('main')
    gitClient.getOriginUrl.mockResolvedValue('https://github.com/my-company/my-repo.git')
  })

  describe('validateInputs', () => {
    it('should throw an error if versionBump is invalid', async () => {
      const options = { ...OPTIONS }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      options.versionBump = 'invalid-option' as any

      await expect(process(options)).rejects.toThrow('Invalid version-bump option: invalid-option. Valid options are: default-minor, default-patch')
    })
  })

  describe('git state', () => {
    // release-test A17
    it('should explain a missing checkout', async () => {
      gitClient.getCurrentBranch.mockRejectedValue(Object.assign(new Error('Command failed'), { stderr: 'fatal: not a git repository (or any of the parent directories): .git\n' }))

      await expect(process()).rejects.toThrow('/nonexistent is not a git repository: run actions/checkout before agilecustoms/release')
    })

    it('should rethrow other git errors', async () => {
      gitClient.getCurrentBranch.mockRejectedValue(new Error('spawn git ENOENT'))

      await expect(process()).rejects.toThrow('spawn git ENOENT')
    })

    // release-test A19: workflow_dispatch on a tag
    it('should explain a detached HEAD', async () => {
      gitClient.getCurrentBranch.mockResolvedValue('HEAD')

      await expect(process()).rejects.toThrow('The workflow runs on a tag or a commit (detached HEAD)')
      await expect(process({ ...OPTIONS, version: '1.2.3' })).rejects.toThrow('detached HEAD')
    })

    it('should allow a dev-release on a detached HEAD (config only)', async () => {
      gitClient.getCurrentBranch.mockResolvedValue('HEAD')

      expect((await process({ ...OPTIONS, devRelease: true })).version).toBe('')
    })
  })

  describe('normal flow', () => {
    it('should call release calculator', async () => {
      try {
        await process()
      } catch {}

      expect(releaseCalculator.run).toHaveBeenCalledOnce()
    })

    it('should pass the config input to release calculator', async () => {
      const options = { ...OPTIONS, config: 'types:\n  feat: false\nbreaking: minor\n' }

      try {
        await process(options)
      } catch {}

      const args = releaseCalculator.run.mock.calls[0]
      expect(args![0].breaking).toBe('minor')
      expect(args![0].types).not.toHaveProperty('feat')
    })

    it('should generate changelog if changelogFile is provided', async () => {
      const options = { ...OPTIONS, changelogFile: 'CHANGELOG.md', changelogTitle: 'Changelog' }
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      await process(options)

      expect(changelogGenerator.generate).toHaveBeenCalledWith('CHANGELOG.md', 'Release notes', 'Changelog')
    })

    it('should generate the default changelog w/o changelog inputs', async () => {
      const options = { ...OPTIONS, changelogFile: undefined }
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process(options)

      expect(changelogGenerator.generate).toHaveBeenCalledWith('CHANGELOG.md', 'Release notes', '# Changelog')
      expect(result.changelogFile).toBe('CHANGELOG.md')
    })

    it('should write nothing in dry run, outputs are set', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process({ ...OPTIONS, changelogFile: 'CHANGELOG.md', dryRun: true })

      expect(changelogGenerator.generate).not.toHaveBeenCalled()
      expect(result.notes).toBe('') // the notes file is not written
      expect(result.notesTmpFile).toBe('')
      expect(result.version).toBe('1.0.0')
      expect(result.gitTags).toEqual(['v1.0.0', 'v1.0', 'v1', 'latest'])
      expect(console.log).toHaveBeenCalledWith('Dry run: release 1.0.0 from branch main, release notes:\nRelease notes')
    })

    it('should not generate changelog if changelogFile is false', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process()

      expect(changelogGenerator.generate).not.toHaveBeenCalled()
      expect(result.changelogFile).toBe('')
    })

    it('should return release with nextVersion and notes', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process()

      expect(result).toBeTruthy()
      if (result) {
        expect(result.version).toBe('1.0.0')
        expect(result.notes).toBe('Release notes')
      }
    })
    it('should infer tag format from gitTag and apply it only to gitTags', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.2.3', gitTag: 'release-1.2.3-final', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process()

      expect(result.version).toBe('1.2.3')
      expect(result.gitTags).toEqual(['release-1.2.3-final', 'release-1.2-final', 'release-1-final', 'latest'])
      expect(result.tags).toEqual(['1.2.3', '1.2', '1', 'latest'])
    })

    it('should support bare tag format', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.2.3', gitTag: '1.2.3', notes: 'Release notes',
        branch: { name: 'main' }
      })

      const result = await process({ ...OPTIONS, tagFormat: '${version}' })

      expect(result.gitTags).toEqual(['1.2.3', '1.2', '1', 'latest'])
      expect(result.tags).toEqual(['1.2.3', '1.2', '1', 'latest'])
    })
  })

  describe('release calculator errors', () => {
    it('should throw an error if next release has no notes', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v1.0.0', notes: '',
      })

      await expect(process()).rejects.toThrow('No release notes found in the next release. This is unexpected')
    })

    it('should throw an error if gitTag does not contain version', async () => {
      releaseCalculator.run.mockResolvedValue({
        version: '1.0.0', gitTag: 'v2.0.0', notes: 'Release notes',
        branch: { name: 'main' }
      })

      await expect(process()).rejects.toThrow('Git tag "v2.0.0" does not contain version "1.0.0". This is unexpected')
    })

    it('should throw ex if release calculator returns false', async () => {
      releaseCalculator.run.mockResolvedValue(false)

      await expect(process()).rejects.toThrow('Unable to generate new version, please check PR commits\' messages (or aggregated message if used sqush commits)')
    })
  })

  describe('channel and tags inference', () => {
    async function release(version: string, branch: BranchObject, floatingTags = true): Promise<ReleaseDetails> {
      releaseCalculator.run.mockResolvedValue({
        version, gitTag: `v${version}`, notes: 'Release notes',
        branch
      })
      const options = { ...OPTIONS, floatingTags }
      const result = await process(options)
      expect(result).toBeTruthy()
      return result
    }

    describe('floatingTags true', () => {
      it('minor-maintenance-default-channel', async () => {
        const branch = { name: '1.1.x' }
        const result = await release('1.1.1', branch)
        expect(result.channel).toBe('1.1.x')
        expect(result.gitTags).toEqual(['v1.1.1', 'v1.1'])
        expect(result.tags).toEqual(['1.1.1', '1.1'])
      })

      it('minor-maintenance-branch', async () => {
        const branch = { name: '1.1.x', channel: '1.1.x' }
        const result = await release('1.1.1', branch)
        expect(result.channel).toBe('1.1.x')
        expect(result.gitTags).toEqual(['v1.1.1', 'v1.1'])
        expect(result.tags).toEqual(['1.1.1', '1.1', '1.1.x'])
      })

      it('minor-maintenance-channel', async () => {
        const branch = { name: '1.1.x', channel: 'legacy' }
        const result = await release('1.1.1', branch)
        expect(result.channel).toBe('legacy')
        expect(result.gitTags).toEqual(['v1.1.1', 'v1.1', 'legacy'])
        expect(result.tags).toEqual(['1.1.1', '1.1', 'legacy'])
      })

      it('maintenance-default', async () => {
        const branch = { name: '1.x.x' }
        const result = await release('1.6.0', branch)
        expect(result.channel).toBe('1.x.x')
        expect(result.gitTags).toEqual(['v1.6.0', 'v1.6', 'v1'])
        expect(result.tags).toEqual(['1.6.0', '1.6', '1'])
      })

      it('maintenance-branch', async () => {
        const branch = { name: '1.x.x', channel: '1.x.x' }
        const result = await release('1.6.0', branch)
        expect(result.channel).toBe('1.x.x')
        expect(result.gitTags).toEqual(['v1.6.0', 'v1.6', 'v1'])
        expect(result.tags).toEqual(['1.6.0', '1.6', '1', '1.x.x'])
      })

      it('maintenance-channel', async () => {
        const branch = { name: '1.x.x', channel: 'support' }
        const result = await release('1.6.0', branch)
        expect(result.channel).toBe('support')
        expect(result.gitTags).toEqual(['v1.6.0', 'v1.6', 'v1', 'support'])
        expect(result.tags).toEqual(['1.6.0', '1.6', '1', 'support'])
      })

      it('main-default', async () => {
        const branch = { name: 'main' }
        const result = await release('2.3.0', branch)
        expect(result.channel).toBe('latest')
        expect(result.gitTags).toEqual(['v2.3.0', 'v2.3', 'v2', 'latest'])
        expect(result.tags).toEqual(['2.3.0', '2.3', '2', 'latest'])
      })

      it('main-no-channel', async () => {
        const branch = { name: 'main', channel: '' }
        const result = await release('2.3.0', branch)
        expect(result.channel).toBe('latest')
        expect(result.gitTags).toEqual(['v2.3.0', 'v2.3', 'v2'])
        expect(result.tags).toEqual(['2.3.0', '2.3', '2'])
      })

      it('main-branch', async () => {
        const branch = { name: 'main', channel: 'main' }
        const result = await release('2.3.0', branch)
        expect(result.channel).toBe('main')
        expect(result.gitTags).toEqual(['v2.3.0', 'v2.3', 'v2'])
        expect(result.tags).toEqual(['2.3.0', '2.3', '2', 'main'])
      })

      it('main-channel', async () => {
        const branch = { name: 'main', channel: 'stable' }
        const result = await release('2.3.0', branch)
        expect(result.channel).toBe('stable')
        expect(result.gitTags).toEqual(['v2.3.0', 'v2.3', 'v2', 'stable'])
        expect(result.tags).toEqual(['2.3.0', '2.3', '2', 'stable'])
      })

      it('prerelease-default', async () => {
        const branch = { name: 'beta', prerelease: true }
        const result = await release('3.0.0-beta.4', branch)
        expect(result.channel).toBe('beta')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4'])
        expect(result.tags).toEqual(['3.0.0-beta.4'])
      })

      it('prerelease-no-channel', async () => {
        const branch = { name: 'beta', channel: '', prerelease: true }
        const result = await release('3.0.0-beta.4', branch)
        expect(result.channel).toBe('beta')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4'])
        expect(result.tags).toEqual(['3.0.0-beta.4'])
      })

      it('prerelease-branch', async () => {
        const branch = { name: 'beta', channel: 'beta', prerelease: true }
        const result = await release('3.0.0-beta.4', branch)
        expect(result.channel).toBe('beta')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4'])
        expect(result.tags).toEqual(['3.0.0-beta.4', 'beta'])
      })

      it('prerelease-channel', async () => {
        const branch = { name: 'beta', channel: 'next', prerelease: true }
        const result = await release('3.0.0-beta.4', branch)
        expect(result.channel).toBe('next')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4', 'next'])
        expect(result.tags).toEqual(['3.0.0-beta.4', 'next'])
      })

      it('prerelease-channel-expanded', async () => {
        const branch = { name: 'next', channel: 'release-next', prerelease: true }

        releaseCalculator.run.mockResolvedValue({
          version: '3.0.0-beta.4', gitTag: 'v3.0.0-beta.4', notes: 'Release notes', channel: 'release-next',
          branch
        })
        const result = await process()
        expect(result.channel).toBe('release-next')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4', 'release-next'])
        expect(result.tags).toEqual(['3.0.0-beta.4', 'release-next'])
      })
    })

    describe('floatingTags false', () => {
      const floatingTags = false

      it('main-default', async () => {
        const branch = { name: 'main' }
        const result = await release('2.3.0', branch, floatingTags)
        expect(result.channel).toBe('latest')
        expect(result.gitTags).toEqual(['v2.3.0'])
        expect(result.tags).toEqual(['2.3.0'])
      })

      it('prerelease-channel', async () => {
        const branch = { name: 'beta', channel: 'next', prerelease: true }
        const result = await release('3.0.0-beta.4', branch, floatingTags)
        expect(result.channel).toBe('next')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4'])
        expect(result.tags).toEqual(['3.0.0-beta.4'])
      })

      it('prerelease-channel-expanded', async () => {
        const branch = { name: 'next', channel: 'release-next', prerelease: true }

        releaseCalculator.run.mockResolvedValue({
          version: '3.0.0-beta.4', gitTag: 'v3.0.0-beta.4', notes: 'Release notes', channel: 'release-next',
          branch
        })
        const result = await process({ ...OPTIONS, floatingTags })
        expect(result.channel).toBe('release-next')
        expect(result.gitTags).toEqual(['v3.0.0-beta.4'])
        expect(result.tags).toEqual(['3.0.0-beta.4'])
      })
    })
  })

  describe('version_bump', () => {
    it.each([
      ['default-minor', 'minor'],
      ['default-patch', 'patch']
    ])('should pass %s to the calculator as the default release type %s', async (versionBump, type) => {
      releaseCalculator.run.mockResolvedValue({ version: '1.0.0', gitTag: 'v1.0.0', notes: '', branch: { name: 'main' } })

      await process({ ...OPTIONS, versionBump: versionBump as ReleaseOptions['versionBump'] })

      expect(releaseCalculator.run).toHaveBeenCalledTimes(1)
      expect(releaseCalculator.run.mock.calls[0]![2]).toBe(type)
    })

    it('should return no release notes for a release by version-bump', async () => {
      releaseCalculator.run.mockResolvedValue({ version: '1.0.0', gitTag: 'v1.0.0', notes: '', branch: { name: 'main' } })

      const result = await process({ ...OPTIONS, versionBump: 'default-patch' })

      expect(result.version).toBe('1.0.0')
      expect(result.notesTmpFile).toBe('')
      expect(result.notes).toBe('')
    })
  })

  describe('config output', () => {
    it('should return the effective configuration as JSON with the keys of .release.yml', async () => {
      const result = await process({ ...OPTIONS, version: '1.2.4', config: 'release-gh: false\nrules: [{ scope: ui, release: patch }]' })

      const config = JSON.parse(result.config)
      expect(config).toMatchObject({ 'floating-tags': true, 'changelog': false, 'release-gh': false })
      expect(config['rules']).toEqual([{ scope: 'ui', release: 'patch' }])
      expect(config['types']['feat']).toEqual({ release: 'minor', section: 'Features' })
      expect(config).not.toHaveProperty('repositoryUrl')
    })
  })

  describe('dev-release', () => {
    it('should return only the configuration, on any branch', async () => {
      gitClient.getCurrentBranch.mockResolvedValue('feature/x')

      const result = await process({ ...OPTIONS, devRelease: true, config: 'release-gh: false' })

      expect(releaseCalculator.run).not.toHaveBeenCalled()
      expect(JSON.parse(result.config)['release-gh']).toBe(false)
      expect(result).toMatchObject({ version: '', gitTags: [], tags: [], channel: '', notesTmpFile: '', changelogFile: '' })
      expect(result.notes).toBe('')
    })
  })

  describe('explicit version', () => {
    it('should not call release calculator', async () => {
      await process({ ...OPTIONS, version: '2025.08.13' })

      expect(releaseCalculator.run).not.toHaveBeenCalled()
    })

    it('should return no notes and prerelease false', async () => {
      const result = await process({ ...OPTIONS, version: '2025.08.13' })

      expect(result.notes).toBe('')
      expect(result.prerelease).toBe(false)
    })

    it('should strip v prefix from explicit version', async () => {
      const result = await process({ ...OPTIONS, version: 'v1.2.4', floatingTags: false })

      expect(result.version).toBe('1.2.4')
      expect(result.gitTags).toEqual(['v1.2.4'])
      expect(result.tags).toEqual(['1.2.4'])
    })

    it('should apply input tag format to git tags', async () => {
      const result = await process({ ...OPTIONS, version: '1.2.4', floatingTags: true, tagFormat: '${version}' })

      expect(result.version).toBe('1.2.4')
      expect(result.gitTags).toEqual(['1.2.4', '1.2', '1', 'latest'])
      expect(result.tags).toEqual(['1.2.4', '1.2', '1', 'latest'])
    })

    it('should use default tag format v${version} if no input tag format', async () => {
      const result = await process({ ...OPTIONS, version: '1.2.4', floatingTags: false, tagFormat: undefined })

      expect(result.gitTags).toEqual(['v1.2.4'])
    })

    it('should fail if the branch is not in branches', async () => {
      gitClient.getCurrentBranch.mockResolvedValue('feature')

      await expect(process({ ...OPTIONS, version: '1.2.4' })).rejects.toThrow('Branch "feature" not found in branches')
    })

    describe('no floating tags', () => {
      it('channel-default', async () => {
        const result = await process({ ...OPTIONS, version: '1.2.4', floatingTags: false })

        expect(result.gitTags).toEqual(['v1.2.4'])
        expect(result.tags).toEqual(['1.2.4'])
        expect(result.channel).toBe('latest')
      })

      it('channel-false', async () => {
        const config = 'branches: [{ name: main, channel: false }]'

        const result = await process({ ...OPTIONS, version: '1.3.0', floatingTags: false, config })

        expect(result.gitTags).toEqual(['v1.3.0'])
        expect(result.tags).toEqual(['1.3.0'])
        expect(result.channel).toBe('latest') // same as the generated release: no channel tag, the default channel
      })

      it('channel-release', async () => {
        const config = 'branches: [{ name: main, channel: release }]'

        const result = await process({ ...OPTIONS, version: '2.1', floatingTags: false, config })

        expect(result.gitTags).toEqual(['v2.1'])
        expect(result.tags).toEqual(['2.1'])
        expect(result.channel).toBe('release')
      })
    })

    describe('floating tags', () => {
      it('channel-default', async () => {
        const result = await process({ ...OPTIONS, version: '1.2.4', floatingTags: true })

        expect(result.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1', 'latest'])
        expect(result.tags).toEqual(['1.2.4', '1.2', '1', 'latest'])
        expect(result.channel).toBe('latest')
      })

      it('channel-false', async () => {
        const config = 'branches: [{ name: main, channel: false }]'

        const result = await process({ ...OPTIONS, version: '1.3.0', floatingTags: true, config })

        expect(result.gitTags).toEqual(['v1.3.0', 'v1.3', 'v1'])
        expect(result.tags).toEqual(['1.3.0', '1.3', '1'])
        expect(result.channel).toBe('latest')
      })

      it('channel-branch', async () => {
        const config = 'branches: [{ name: main, channel: main }]'

        const result = await process({ ...OPTIONS, version: '2.0.0', floatingTags: true, config })

        expect(result.gitTags).toEqual(['v2.0.0', 'v2.0', 'v2'])
        expect(result.tags).toEqual(['2.0.0', '2.0', '2', 'main'])
        expect(result.channel).toBe('main')
      })

      it('channel-placeholder', async () => {
        const config = 'branches: [{ name: main, channel: "${name}-channel" }]'

        const result = await process({ ...OPTIONS, version: '2.1', floatingTags: true, config })

        expect(result.gitTags).toEqual(['v2.1', 'v2', 'main-channel'])
        expect(result.tags).toEqual(['2.1', '2', 'main-channel'])
        expect(result.channel).toBe('main-channel')
      })

      it('should give a prerelease version only the channel tag', async () => {
        const result = await process({ ...OPTIONS, version: '1.2.3-beta.1', floatingTags: true })

        expect(result.gitTags).toEqual(['v1.2.3-beta.1', 'latest'])
        expect(result.tags).toEqual(['1.2.3-beta.1', 'latest'])
        expect(result.prerelease).toBe(false)
      })

      it('should take the prerelease branch as the channel, w/o a channel tag', async () => {
        gitClient.getCurrentBranch.mockResolvedValue('next')

        const result = await process({ ...OPTIONS, version: '2.0.0-beta.1', floatingTags: true })

        expect(result.channel).toBe('next')
        expect(result.prerelease).toBe(true)
        expect(result.gitTags).toEqual(['v2.0.0-beta.1'])
        expect(result.tags).toEqual(['2.0.0-beta.1'])
      })

      it('should give a minor maintenance branch no major floating version', async () => {
        gitClient.getCurrentBranch.mockResolvedValue('1.2.x')

        const result = await process({ ...OPTIONS, version: '1.2.5', floatingTags: true })

        expect(result.channel).toBe('1.2.x')
        expect(result.gitTags).toEqual(['v1.2.5', 'v1.2'])
        expect(result.tags).toEqual(['1.2.5', '1.2'])
      })
    })
  })
})
