import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('explicit-version')

// no commits are analyzed, the channel and floating versions come from the branch in `branches`
describe('explicit-version', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const checkout = helper.checkout.bind(helper)
  const commit = helper.commit.bind(helper)
  const runReleaseGen = helper.runReleaseGen.bind(helper)

  it('no-floating-tags', async () => {
    await checkout('main')
    await commit('msg')

    const release: Release = await runReleaseGen({ version: '1.2.4', floatingTags: false })

    expect(release.version).toBe('1.2.4')
    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['v1.2.4'])
    expect(release.tags).toEqual(['1.2.4'])
    expect(release.notes).toBe('')
    expect(release.notesTmpFile).toBe('')
  })

  it('channel-default', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: 'v1.2.4' })

    expect(release.version).toBe('1.2.4')
    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1', 'latest'])
    expect(release.tags).toEqual(['1.2.4', '1.2', '1', 'latest'])
    expect(release.prerelease).toBe(false)
  })

  // the channel is the branch name: it is not a git tag, and not an artifact tag either (same as channel: false)
  it('channel-branch', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: '2.0.0', branches: [{ name: 'main', channel: 'main' }] })

    expect(release.channel).toBe('main')
    expect(release.gitTags).toEqual(['v2.0.0', 'v2.0', 'v2'])
    expect(release.tags).toEqual(['2.0.0', '2.0', '2', 'main'])
  })

  // no channel tag, the channel output stays the default (same as a generated release with channel: false)
  it('channel-false', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: '1.2.4', branches: [{ name: 'main', channel: false }] })

    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1'])
    expect(release.tags).toEqual(['1.2.4', '1.2', '1'])
  })

  it('channel-custom', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: '1.2.4', branches: [{ name: 'main', channel: 'next' }] })

    expect(release.channel).toBe('next')
    expect(release.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1', 'next'])
    expect(release.tags).toEqual(['1.2.4', '1.2', '1', 'next'])
  })

  // a prerelease version from a release branch: no floating versions, the channel of the branch (latest) moves
  it('prerelease-version', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: '2.0.0-beta.1' })

    expect(release.channel).toBe('latest')
    expect(release.prerelease).toBe(false)
    expect(release.gitTags).toEqual(['v2.0.0-beta.1', 'latest'])
    expect(release.tags).toEqual(['2.0.0-beta.1', 'latest'])
  })

  // a prerelease branch: the channel is the branch name, so no channel tag at all
  it('prerelease-branch', async () => {
    await checkout('test-beta')

    const release: Release = await runReleaseGen({ version: '4.0.0-beta.2', branches: [{ name: 'test-beta', prerelease: 'beta' }] })

    expect(release.channel).toBe('test-beta')
    expect(release.prerelease).toBe(true)
    expect(release.gitTags).toEqual(['v4.0.0-beta.2'])
    expect(release.tags).toEqual(['4.0.0-beta.2'])
  })

  // maintenance branch by the default glob: the channel is the branch name, 1.2.x releases no major floating version
  it('maintenance-branch', async () => {
    await checkout('1.2.x')

    const release: Release = await runReleaseGen({ version: '1.2.5', branches: undefined })

    expect(release.channel).toBe('1.2.x')
    expect(release.gitTags).toEqual(['v1.2.5', 'v1.2'])
    expect(release.tags).toEqual(['1.2.5', '1.2'])
  })

  // the effective configuration goes to the config output as JSON with the keys of .release.yml
  it('config-output', async () => {
    await checkout('main')

    const defaults: Release = await runReleaseGen({ version: '1.2.4' })
    const configured: Release = await runReleaseGen({ version: '1.2.5', config: 'release-gh: false\n' })

    expect(JSON.parse(defaults.config)).toMatchObject({ 'branches': ['main'], 'tag-format': 'v${version}', 'release-gh': true })
    expect(JSON.parse(configured.config)['release-gh']).toBe(false)
  })

  it('tag-format', async () => {
    await checkout('main')

    const release: Release = await runReleaseGen({ version: '1.2.4', tagFormat: '${version}' })

    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['1.2.4', '1.2', '1', 'latest'])
    expect(release.tags).toEqual(['1.2.4', '1.2', '1', 'latest'])
  })

  it('branch-not-in-branches', async () => {
    await checkout('int-test050')

    const error = await TestHelper.expectError(() => runReleaseGen({ version: '1.2.4', branches: ['main'] }))

    expect(error).toBe('Branch "int-test050" not found in branches: ["main"]')
  })
})
