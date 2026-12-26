import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../../src/config/Config.js'
import type { RepositoryConfig } from '../../src/config/ConfigLoader.js'
import { ReleaseCalculator } from '../../src/release/ReleaseCalculator.js'
import type { GitClient, GitCommit } from '../../src/service/GitClient.js'

const git = {
  isValidTagName: vi.fn(),
  getRemoteBranches: vi.fn(),
  fetchBranch: vi.fn(),
  fetchNotes: vi.fn(),
  getTagNoteLines: vi.fn(),
  getTags: vi.fn(),
  getTagCommit: vi.fn(),
  getCommits: vi.fn()
}

const CONFIG: RepositoryConfig = { ...DEFAULT_CONFIG, branches: ['main'], repositoryUrl: 'https://github.com/my-company/my-repo.git' }

function commit(message: string, hash = 'abcdef1234567890abcdef1234567890abcdef12'): GitCommit {
  return { hash, committerDate: '2026-12-16T10:00:00Z', message }
}

describe('ReleaseCalculator', () => {
  const calculator = new ReleaseCalculator(git as unknown as GitClient)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    git.isValidTagName.mockResolvedValue(true)
    git.getRemoteBranches.mockResolvedValue(['main', 'feature'])
    git.getTagNoteLines.mockResolvedValue([' (tag: v1.2.0)\t{"channels":[null]}'])
    git.getTags.mockResolvedValue(['v1.0.0', 'v1.2.0', 'latest'])
    git.getTagCommit.mockResolvedValue(undefined)
    git.getCommits.mockResolvedValue([commit('fix: null pointer\n\nCloses #12')])
  })

  it('should compute the next version and notes from the commits since the last tag', async () => {
    const result = await calculator.run(CONFIG, 'main')

    expect(git.fetchBranch).toHaveBeenCalledWith('https://github.com/my-company/my-repo.git', 'main', 'main')
    expect(git.getCommits).toHaveBeenCalledWith('v1.2.0')
    expect(result).toMatchObject({ version: '1.2.1', gitTag: 'v1.2.1', channel: null, branch: { name: 'main' } })
    expect(result && result.notes).toContain('## [1.2.1](https://github.com/my-company/my-repo/compare/v1.2.0...v1.2.1)')
    expect(result && result.notes).toContain('* null pointer ([abcdef1](https://github.com/my-company/my-repo/commit/abcdef1234567890abcdef1234567890abcdef12)), closes [#12](https://github.com/my-company/my-repo/issues/12)')
  })

  it('should return false when no commit calls for a release', async () => {
    git.getCommits.mockResolvedValue([commit('foo: x'), commit('')])

    expect(await calculator.run(CONFIG, 'main')).toBe(false)
  })

  it('should release the default type (version-bump) w/o notes when no commit calls for a release', async () => {
    git.getCommits.mockResolvedValue([commit('foo: x')])

    expect(await calculator.run(CONFIG, 'main', 'minor')).toMatchObject({ version: '1.3.0', gitTag: 'v1.3.0', notes: '' })
  })

  it('should ignore the default type (version-bump) when a commit calls for a release', async () => {
    git.getCommits.mockResolvedValue([commit('feat: x')])

    const result = await calculator.run(CONFIG, 'main', 'patch')

    expect(result).toMatchObject({ version: '1.3.0' })
    expect(result && result.notes).toContain('* x')
  })

  it('should fail when the git tag of the next version already exists (release-test Z04)', async () => {
    git.getTagCommit.mockResolvedValue('5fcd5a0e1234567890abcdef1234567890abcdef')

    await expect(calculator.run(CONFIG, 'main')).rejects.toThrow('Git tag v1.2.1 already exists (commit 5fcd5a0)')
    expect(git.getTagCommit).toHaveBeenCalledWith('v1.2.1')
  })

  it('should fail when the channel of the branch is a version tag (release-test X05)', async () => {
    const config = { ...CONFIG, branches: [{ name: 'main', channel: 'v1.2.3' }] }

    await expect(calculator.run(config, 'main')).rejects.toThrow('The channel "v1.2.3" of branch main is a version tag'
      + ' (tag-format v${version}), the channel tag would move it: rename the channel (key branches of the configuration)')
    expect(git.getCommits).not.toHaveBeenCalled()
  })

  it('should release to a channel that is not a version tag in the tag format', async () => {
    const config = { ...CONFIG, branches: [{ name: 'main', channel: 'v1.2.3' }], tagFormat: 'release-${version}' }
    git.getTags.mockResolvedValue(['release-1.2.0'])

    expect(await calculator.run(config, 'main')).toMatchObject({ gitTag: 'release-1.2.1', channel: 'v1.2.3' })
  })

  it('should fail on a tag format w/o version or with an invalid tag name', async () => {
    const error = 'Invalid tag format (key tag-format of the configuration)'
    await expect(calculator.run({ ...CONFIG, tagFormat: 'blah' }, 'main')).rejects.toThrow(error)

    git.isValidTagName.mockResolvedValue(false)
    await expect(calculator.run({ ...CONFIG, tagFormat: 'v1:${version}' }, 'main')).rejects.toThrow(error)
  })

  it('should fail when the branch is not a release branch', async () => {
    await expect(calculator.run(CONFIG, 'feature')).rejects.toThrow('Branch "feature" not found in branches: ["main"]')
  })

  it('should fail when the branch is not on the remote', async () => {
    git.getRemoteBranches.mockResolvedValue(['feature'])

    await expect(calculator.run(CONFIG, 'main')).rejects.toThrow('Branch "main" not found on the remote')
  })

  it('should fail when the next version is out of the branch range', async () => {
    git.getRemoteBranches.mockResolvedValue(['main', '1.x.x'])
    git.getTags.mockImplementation(async (branch: string) => branch === 'main' ? ['v1.0.0', 'v1.2.0', 'v2.0.0'] : ['v1.0.0', 'v1.2.0'])
    git.getCommits.mockResolvedValue([commit('feat!: x')])

    await expect(calculator.run({ ...CONFIG, branches: ['main', '1.x.x'] }, '1.x.x')).rejects.toThrow('The release 2.0.0 on branch 1.x.x cannot be published as it is out of range >=1.2.0 <2.0.0')
  })
})
