import { beforeAll, beforeEach, afterEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('version-bump')

describe('version-bump', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const checkout = helper.checkout.bind(helper)
  const commit = helper.commit.bind(helper)
  const runReleaseGen = helper.runReleaseGen.bind(helper)
  const git = helper.git.bind(helper)

  it('should-bump-minor', async () => {
    const branch = 'int-test050'
    await checkout(branch)
    await commit('test commit')

    const release: Release = await runReleaseGen({ versionBump: 'default-minor' })

    expect(release.version).toBe('0.6.0')
    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['v0.6.0', 'v0.6', 'v0', 'latest'])
    expect(release.tags).toEqual(['0.6.0', '0.6', '0', 'latest'])
    expect(release.notesTmpFile).toBe('')
    // the synthetic commit is reverted
    expect(await git('log -1 --format=%s')).toBe('test commit')
    expect(await git('status --porcelain')).toBe('')
  })

  // no release notes, so the changelog is not written even if enabled
  it('should-bump-patch', async () => {
    const branch = 'int-test050'
    await checkout(branch)
    await commit('test commit')

    const release: Release = await runReleaseGen({ versionBump: 'default-patch', changelogFile: 'CHANGELOG.md' })

    expect(release.version).toBe('0.5.1')
    expect(release.gitTags).toEqual(['v0.5.1', 'v0.5', 'v0', 'latest'])
    expect(release.notesTmpFile).toBe('')
    expect(await helper.readFile('CHANGELOG.md')).toBeUndefined()
  })

  it('should-return-notesTmpFile', async () => {
    const branch = 'int-test050'
    await checkout(branch)
    await commit('feat: commit')

    const release: Release = await runReleaseGen({ versionBump: 'default-patch' })

    expect(release.version).toBe('0.6.0')
    expect(release.notesTmpFile).toBeTruthy() // /tmp/release-gen-notes-kuhpg1g7mt
  })
})
