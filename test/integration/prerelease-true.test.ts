import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import type { BranchSpec } from '../../src/model.js'
import { TestHelper, type Release } from './TestHelper.js'

const helper = new TestHelper('prerelease-true')

describe('prerelease-true', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runBreaking = helper.runBreaking.bind(helper)

  it('channel-default', async () => {
    const branch = 'test-next' // latest tag v3.1.2
    const releaseBranches: BranchSpec[] = ['main', {
      name: branch,
      prerelease: true
    }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-test-next.1')
    expect(release.channel).toBe('test-next')
    expect(release.gitTags).toEqual(['v4.0.0-test-next.1'])
    expect(release.tags).toEqual(['4.0.0-test-next.1'])
    expect(release.prerelease).toBe(true)
  })

  it('channel-false', async () => {
    const branch = 'test-next' // latest tag v3.1.2
    const releaseBranches: BranchSpec[] = ['main', {
      name: branch,
      prerelease: true,
      channel: false
    }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-test-next.1')
    expect(release.channel).toBe('test-next')
    expect(release.gitTags).toEqual(['v4.0.0-test-next.1'])
    expect(release.tags).toEqual(['4.0.0-test-next.1'])
  })

  it('channel-branch', async () => {
    const branch = 'test-next' // latest tag v3.1.2
    const releaseBranches: BranchSpec[] = ['main', {
      name: branch,
      prerelease: true,
      channel: branch
    }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-test-next.1')
    expect(release.channel).toBe('test-next')
    expect(release.gitTags).toEqual(['v4.0.0-test-next.1'])
    expect(release.tags).toEqual(['4.0.0-test-next.1', 'test-next'])
  })

  it('channel-custom', async () => {
    const branch = 'test-next' // latest tag v3.1.2
    const releaseBranches: BranchSpec[] = ['main', {
      name: branch,
      prerelease: true,
      channel: 'beta'
    }]

    const release: Release = await runBreaking(branch, { releaseBranches })

    expect(release.version).toBe('4.0.0-test-next.1')
    expect(release.channel).toBe('beta')
    expect(release.gitTags).toEqual(['v4.0.0-test-next.1', 'beta'])
    expect(release.tags).toEqual(['4.0.0-test-next.1', 'beta'])
  })
})
