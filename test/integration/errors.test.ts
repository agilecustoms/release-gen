import { beforeAll, beforeEach, afterEach, expect, describe, it } from 'vitest'
import { TestHelper } from './TestHelper.js'

const helper = new TestHelper('errors')

describe('errors', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runFix = helper.runFix.bind(helper)

  it('no version in tag format', async () => {
    const branch = 'int-test050'

    const error = await TestHelper.expectError(async () => {
      await runFix(branch, { tagFormat: 'blah' })
    })
    expect(error).toContain('Invalid tag format (tag-format input or tagFormat in .releaserc.json)')
  })

  it('tag format has unsupported symbol', async () => {
    const branch = 'int-test050'

    const error = await TestHelper.expectError(async () => {
      await runFix(branch, { tagFormat: 'v1:${version}' })
    })
    expect(error).toContain('Invalid tag format (tag-format input or tagFormat in .releaserc.json)')
  })

  it('incorrect json configuration', async () => {
    const branch = 'int-test050'

    const error = await TestHelper.expectError(async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await runFix(branch, { releaseBranches: {} as any })
    })
    expect(error).toContain(`Release branch name is required: {}`)
  })

  it('branch not in release branches', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { releaseBranches: ['main'] })
    })
    expect(error).toBe('Branch "int-test050" not found in branches: ["main"]')
  })

  it('unsupported preset', async () => {
    const releasePlugins = [['@semantic-release/commit-analyzer', { preset: 'angular' }]]

    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { releasePlugins })
    })
    expect(error).toBe('Starting from v4 (Feb 1, 2026) only "conventionalcommits" preset supported. Encountered "angular"')
  })

  it('invalid version bump', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { versionBump: 'major' })
    })
    expect(error).toBe('Invalid version-bump value: "major"')
  })

  // release rules disable 'feat', so even the synthetic commit of version_bump gives no release
  it('version bump gives no release', async () => {
    await helper.checkout('int-test050')
    await helper.commit('test commit')
    const releasePlugins = [['@semantic-release/commit-analyzer', {
      releaseRules: [{ type: 'feat', release: false }]
    }]]

    const error = await TestHelper.expectError(async () => {
      await helper.runReleaseGen({ releasePlugins, versionBump: 'default-minor' })
    })

    expect(error).toContain('Unable to generate new version even with "version-bump"')
    // the synthetic commit is reverted
    expect(await helper.git('log -1 --format=%s')).toBe('test commit')
    expect(await helper.git('status --porcelain')).toBe('')
  })
})
