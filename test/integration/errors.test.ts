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
    expect(error).toBe('config input: tag-format: expected a format with ${version}, got "blah"')
  })

  it('tag format has unsupported symbol', async () => {
    const branch = 'int-test050'

    const error = await TestHelper.expectError(async () => {
      await runFix(branch, { tagFormat: 'v1:${version}' })
    })
    expect(error).toContain('Invalid tag format (key tag-format of the configuration)')
  })

  it('branch without name', async () => {
    const branch = 'int-test050'

    const error = await TestHelper.expectError(async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await runFix(branch, { branches: {} as any })
    })
    expect(error).toBe('config input: branches[0].name: expected a non-empty string, got nothing')
  })

  it('channel is a version tag', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { branches: [{ name: 'int-test050', channel: 'v1.2.3' }] })
    })
    expect(error).toBe('The channel "v1.2.3" of branch int-test050 is a version tag (tag-format v${version}),'
      + ' the channel tag would move it: rename the channel (key branches of the configuration)')
  })

  it('branch not in release branches', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { branches: ['main'] })
    })
    expect(error).toBe('Branch "int-test050" not found in branches: ["main"]')
  })

  // assets/releaserc-present/.releaserc.json: the semantic-release format is not read anymore
  it('releaserc-present', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050')
    })
    expect(error).toBe('.releaserc.json is not read since release-gen 7: move the configuration to .release.yml'
      + ' (https://github.com/agilecustoms/release/blob/main/docs/configuration.md),'
      + ' release-gen 6 prints the equivalent .release.yml in its deprecation warning')
  })

  it('invalid version bump', async () => {
    const error = await TestHelper.expectError(async () => {
      await runFix('int-test050', { versionBump: 'major' })
    })
    expect(error).toBe('Invalid version-bump value: "major"')
  })
})
