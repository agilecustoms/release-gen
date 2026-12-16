import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import type { BranchSpec } from '../../src/model.js'
import { TestHelper, type Release } from './TestHelper.js'

const helper = new TestHelper('prerelease-continue')

// test-beta has v4.0.0-beta.1 with git note channels ["test-beta"]: the previous prerelease is found
// by both the channel (git note) and the prerelease suffix, see release docs/features/prerelease.md
describe('prerelease-continue', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runFix = helper.runFix.bind(helper)
  const runBreaking = helper.runBreaking.bind(helper)

  it('same-prerelease', async () => {
    const branch = 'test-beta'
    const releaseBranches: BranchSpec[] = ['main', { name: branch, prerelease: 'beta' }]

    const release: Release = await runFix(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-beta.2')
    expect(release.channel).toBe('test-beta')
    expect(release.gitTags).toEqual(['v4.0.0-beta.2'])
    expect(release.tags).toEqual(['4.0.0-beta.2'])
    expect(release.prerelease).toBe(true)
    expect(release.notes).toContain('### Bug Fixes')
  })

  // prerelease changed: numbering starts over
  it('prerelease-changed', async () => {
    const branch = 'test-beta'
    const releaseBranches: BranchSpec[] = ['main', { name: branch, prerelease: 'rc' }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-rc.1')
    expect(release.gitTags).toEqual(['v4.0.0-rc.1'])
  })

  // channel changed w/o prerelease change: the previous prerelease is not found, so beta.1 is generated again
  it('channel-changed', async () => {
    const branch = 'test-beta'
    const releaseBranches: BranchSpec[] = ['main', { name: branch, prerelease: 'beta', channel: 'next' }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-beta.1')
    expect(release.channel).toBe('next')
    expect(release.gitTags).toEqual(['v4.0.0-beta.1', 'next'])
    expect(release.tags).toEqual(['4.0.0-beta.1', 'next'])
  })
})
