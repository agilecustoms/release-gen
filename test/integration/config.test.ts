import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('config')

// .release.yml and the config input: the layers are unit-tested, here their effect on a release
describe('config', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  it('release-yml', async () => {
    await helper.checkout('int-test050')
    await helper.commit('docs: readme')
    await helper.commit('fix(deps): bump')
    await helper.writeFile('.release.yml', `
types:
  docs: false
rules:
  - { scope: deps, release: minor }
floating-tags: false
`)

    const release: Release = await helper.runReleaseGen()

    expect(release.version).toBe('0.6.0')
    expect(release.gitTags).toEqual(['v0.6.0'])
    expect(release.notes).toContain('### Bug Fixes')
    expect(release.notes).not.toContain('readme')
  })

  it('config-input-under-release-yml', async () => {
    await helper.checkout('int-test050')
    await helper.commit('feat!: drop legacy')
    await helper.writeFile('.release.yml', 'breaking: minor\n')

    // breaking of .release.yml wins over the config input, floating-tags comes from the config input
    const release: Release = await helper.runReleaseGen({ config: 'breaking: patch\nfloating-tags: false\n' })

    expect(release.version).toBe('0.6.0')
    expect(release.gitTags).toEqual(['v0.6.0'])
  })

  it('release-yml-unknown-key', async () => {
    await helper.checkout('int-test050')
    await helper.writeFile('.release.yml', 'tagFormat: x\n')

    const error = await TestHelper.expectError(() => helper.runReleaseGen())

    expect(error).toBe('.release.yml: unknown key "tagFormat", the keys are: branches, types, rules, breaking, tag-format, floating-tags, changelog')
  })
})
