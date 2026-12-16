import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReleaseOptions } from '../../src/model.js'
import { ReleaseCalculator } from '../../src/release/ReleaseCalculator.js'
import type { GitClient, GitCommit } from '../../src/service/GitClient.js'

const git = {
  getOriginUrl: vi.fn(),
  isValidTagName: vi.fn(),
  getRemoteBranches: vi.fn(),
  fetchBranch: vi.fn(),
  fetchNotes: vi.fn(),
  getTagNoteLines: vi.fn(),
  getTags: vi.fn(),
  getCommits: vi.fn()
}

const OPTIONS: ReleaseOptions = { cwd: '/nonexistent', floatingTags: true, notesTmpFile: '', versionBump: '', branches: ['main'] }

function commit(message: string, hash = 'abcdef1234567890abcdef1234567890abcdef12'): GitCommit {
  return { hash, committerDate: '2026-12-16T10:00:00Z', message }
}

describe('ReleaseCalculator', () => {
  const calculator = new ReleaseCalculator(git as unknown as GitClient)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    git.getOriginUrl.mockResolvedValue('https://github.com/my-company/my-repo.git')
    git.isValidTagName.mockResolvedValue(true)
    git.getRemoteBranches.mockResolvedValue(['main', 'feature'])
    git.getTagNoteLines.mockResolvedValue([' (tag: v1.2.0)\t{"channels":[null]}'])
    git.getTags.mockResolvedValue(['v1.0.0', 'v1.2.0', 'latest'])
    git.getCommits.mockResolvedValue([commit('fix: null pointer\n\nCloses #12')])
  })

  it('should compute the next version and notes from the commits since the last tag', async () => {
    const result = await calculator.run(OPTIONS, 'main')

    expect(git.fetchBranch).toHaveBeenCalledWith('https://github.com/my-company/my-repo.git', 'main', 'main')
    expect(git.getCommits).toHaveBeenCalledWith('v1.2.0')
    expect(result).toMatchObject({ version: '1.2.1', gitTag: 'v1.2.1', channel: null, branch: { name: 'main' } })
    expect(result && result.notes).toContain('## [1.2.1](https://github.com/my-company/my-repo/compare/v1.2.0...v1.2.1)')
    expect(result && result.notes).toContain('* null pointer ([abcdef1](https://github.com/my-company/my-repo/commit/abcdef1234567890abcdef1234567890abcdef12)), closes [#12](https://github.com/my-company/my-repo/issues/12)')
  })

  it('should return false when no commit calls for a release', async () => {
    git.getCommits.mockResolvedValue([commit('chore: x'), commit('')])

    expect(await calculator.run(OPTIONS, 'main')).toBe(false)
  })

  it('should fail on a tag format w/o version or with an invalid tag name', async () => {
    const error = 'Invalid tag format (tag-format input or tagFormat in .releaserc.json)'
    await expect(calculator.run({ ...OPTIONS, tagFormat: 'blah' }, 'main')).rejects.toThrow(error)

    git.isValidTagName.mockResolvedValue(false)
    await expect(calculator.run({ ...OPTIONS, tagFormat: 'v1:${version}' }, 'main')).rejects.toThrow(error)
  })

  it('should fail when the branch is not a release branch', async () => {
    await expect(calculator.run(OPTIONS, 'feature')).rejects.toThrow('Branch "feature" not found in branches: ["main"]')
  })

  it('should fail when the branch is not on the remote', async () => {
    git.getRemoteBranches.mockResolvedValue(['feature'])

    await expect(calculator.run(OPTIONS, 'main')).rejects.toThrow('Branch "main" not found on the remote')
  })

  it('should fail when the next version is out of the branch range', async () => {
    git.getRemoteBranches.mockResolvedValue(['main', '1.x.x'])
    git.getTags.mockImplementation(async (branch: string) => branch === 'main' ? ['v1.0.0', 'v1.2.0', 'v2.0.0'] : ['v1.0.0', 'v1.2.0'])
    git.getCommits.mockResolvedValue([commit('feat!: x')])

    await expect(calculator.run({ ...OPTIONS, branches: ['main', '1.x.x'] }, '1.x.x')).rejects.toThrow('The release 2.0.0 on branch 1.x.x cannot be published as it is out of range >=1.2.0 <2.0.0')
  })
})
