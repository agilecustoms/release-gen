import { beforeAll, beforeEach, afterEach, expect, describe, it } from 'vitest'
import type { BranchSpec } from '../../src/model.js'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('branches')

describe('branches', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runBreaking = helper.runBreaking.bind(helper)
  const runFeat = helper.runFeat.bind(helper)
  const runFix = helper.runFix.bind(helper)

  /**
   * here I test what happens if "branches" in .releaserc.json is not array, but a string "main"
   * So that I safely use options.branches in the code
   */
  it('single-branch', async () => {
    const branch = 'main' // latest tag v4.x.x

    const release: Release = await runBreaking(branch, { releaseBranches: undefined })

    expect(release.version).toBe('5.0.0')
    expect(release.gitTags).toEqual(['v5.0.0', 'v5.0', 'v5', 'latest'])
  })

  // no release_branches input and no .releaserc.json: semantic-release default branches
  it('default-branches-main', async () => {
    const release: Release = await runBreaking('main', { releaseBranches: undefined })

    expect(release.version).toBe('5.0.0')
    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['v5.0.0', 'v5.0', 'v5', 'latest'])
  })

  // maintenance branch matched by the default glob pattern, range inferred from the name
  it('default-branches-maintenance', async () => {
    const release: Release = await runFix('1.x.x', { releaseBranches: undefined })

    expect(release.version).toBe('1.3.1')
    expect(release.channel).toBe('1.x.x')
    expect(release.gitTags).toEqual(['v1.3.1', 'v1.3', 'v1'])
    expect(release.tags).toEqual(['1.3.1', '1.3', '1'])
  })

  it('channel-with-placeholder', async () => {
    const branch = 'int-test050'
    const releaseBranches: ReadonlyArray<BranchSpec> = [{
      name: branch,
      channel: '${name}-channel',
    }]

    const release: Release = await runFeat(branch, { releaseBranches })

    expect(release.channel).toBe('int-test050-channel')
  })
})
