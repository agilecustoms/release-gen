import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('explicit-version')

describe('explicit-version', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const checkout = helper.checkout.bind(helper)
  const commit = helper.commit.bind(helper)
  const runReleaseGen = helper.runReleaseGen.bind(helper)

  describe('no floating tags', () => {
    it('channel-empty', async () => {
      const branch = 'main'
      await checkout(branch)
      await commit('msg')

      const release: Release = await runReleaseGen({ version: '1.2.4', floatingTags: false })

      expect(release.version).toBe('1.2.4')
      expect(release.channel).toBe('latest')
      expect(release.gitTags).toEqual(['v1.2.4'])
      expect(release.tags).toEqual(['1.2.4'])
      expect(release.notes).toBe('')
      expect(release.notesTmpFile).toBe('')
    })
  })

  describe('floating tags', () => {
    it('channel-branch', async () => {
      const branch = 'main'
      await checkout(branch)
      await commit('msg')

      const release: Release = await runReleaseGen({ version: 'v2.0.0', floatingTags: true, releaseChannel: 'main' })

      expect(release.version).toBe('2.0.0')
      expect(release.channel).toBe('main')
      expect(release.gitTags).toEqual(['v2.0.0', 'v2.0', 'v2'])
      expect(release.tags).toEqual(['2.0.0', '2.0', '2', 'main'])
      expect(release.notes).toBe('')
      expect(release.notesTmpFile).toBe('')
    })

    // channel is the branch, but it is not added to tags (same as channel: false in branch spec)
    it('channel-false', async () => {
      await checkout('main')

      const release: Release = await runReleaseGen({ version: '1.2.4', releaseChannel: 'false' })

      expect(release.version).toBe('1.2.4')
      expect(release.channel).toBe('main')
      expect(release.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1'])
      expect(release.tags).toEqual(['1.2.4', '1.2', '1'])
      expect(release.prerelease).toBe(false)
    })

    it('channel-custom', async () => {
      await checkout('main')

      const release: Release = await runReleaseGen({ version: '1.2.4', releaseChannel: 'next' })

      expect(release.channel).toBe('next')
      expect(release.gitTags).toEqual(['v1.2.4', 'v1.2', 'v1', 'next'])
      expect(release.tags).toEqual(['1.2.4', '1.2', '1', 'next'])
    })

    it('prerelease', async () => {
      await checkout('main')

      const release: Release = await runReleaseGen({ version: '2.0.0-beta.1', releaseChannel: 'beta' })

      expect(release.channel).toBe('beta')
      expect(release.gitTags).toEqual(['v2.0.0-beta.1', 'beta'])
      expect(release.tags).toEqual(['2.0.0-beta.1', 'beta'])
    })

    it('tag-format', async () => {
      await checkout('main')

      const release: Release = await runReleaseGen({ version: '1.2.4', tagFormat: '${version}' })

      expect(release.channel).toBe('latest')
      expect(release.gitTags).toEqual(['1.2.4', '1.2', '1', 'latest'])
      expect(release.tags).toEqual(['1.2.4', '1.2', '1', 'latest'])
    })
  })
})
