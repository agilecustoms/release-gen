import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('tag-format')

// bare-tags branch has tag 0.9.0 (no 'v' prefix): the last release is found only with tagFormat '${version}'
describe('tag-format', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runFix = helper.runFix.bind(helper)

  it('tag-format-config-input', async () => {
    const release: Release = await runFix('bare-tags', { tagFormat: '${version}' })

    expect(release.version).toBe('0.9.1')
    expect(release.channel).toBe('latest')
    expect(release.gitTags).toEqual(['0.9.1', '0.9', '0', 'latest'])
    expect(release.tags).toEqual(['0.9.1', '0.9', '0', 'latest'])
  })

  // tag-format comes from .release.yml (assets/tag-format-release-yml), not from the config input
  it('tag-format-release-yml', async () => {
    const release: Release = await runFix('bare-tags')

    expect(release.version).toBe('0.9.1')
    expect(release.gitTags).toEqual(['0.9.1', '0.9', '0', 'latest'])
    expect(release.tags).toEqual(['0.9.1', '0.9', '0', 'latest'])
  })

  // the format is taken from the config input, the existing v0.5.0 tag is not recognized: first release
  it('tag-format-no-matching-tags', async () => {
    const release: Release = await runFix('int-test050', { tagFormat: 'release-${version}' })

    expect(release.version).toBe('1.0.0')
    expect(release.gitTags).toEqual(['release-1.0.0', 'release-1.0', 'release-1', 'latest'])
    expect(release.tags).toEqual(['1.0.0', '1.0', '1', 'latest'])
  })
})
