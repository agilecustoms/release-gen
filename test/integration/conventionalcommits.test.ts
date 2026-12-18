import { beforeAll, beforeEach, afterEach, expect, describe, it } from 'vitest'
import { type Release, SEMANTIC_RELEASE_PLUGINS, TestHelper } from './TestHelper.js'

const helper = new TestHelper('conventionalcommits')

describe('conventionalcommits', () => {
  beforeAll(helper.beforeAll.bind(helper), 20_000)
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const checkout = helper.checkout.bind(helper)
  const commit = helper.commit.bind(helper)
  const runReleaseGen = helper.runReleaseGen.bind(helper)

  // test custom tag format
  // test major version bump with feat! tag
  it('conventionalcommits', async () => {
    await checkout('int-test050')
    await commit('feat(api)!: new major release')

    const release: Release = await runReleaseGen()

    expect(release.version).toBe('1.0.0')
    expect(release.notes).toContain('BREAKING CHANGES')
  })

  // test my own convention settings I'm using internally for agilecustoms projects:
  // 1. disable 'perf:'
  // 2. add "docs:" commit -> "Documentation" section in release notes
  // 2. add "misc:" commit -> "Miscellaneous" section in release notes
  it('conventionalcommits-custom', async () => {
    await checkout('int-test050')

    // check some default types do not do version bump (and also perf is disabled)
    await commit('style: test')
    await commit('refactor: test')
    await commit('test: test')
    await commit('chore: test')
    await commit('build: test')
    await commit('ci: test')
    await commit('perf: perf 1')
    const error = await TestHelper.expectError(async () => {
      await runReleaseGen()
    })
    expect(error).toBe('Unable to generate new version, please check PR commits\' messages (or aggregated message if used sqush commits)')

    // check types that make minor bump, and also perf is disabled
    await commit('perf: test perf')
    await commit('misc: minor improvements')
    await commit('fix: buf fix')
    await commit('docs: test documentation')
    const release = await runReleaseGen()
    expect(release.version).toBe('0.5.1')
    expect(release.notes).toContain('### Bug Fixes')
    expect(release.notes).toContain('### Documentation')
    expect(release.notes).toContain('### Miscellaneous')
  })

  async function commitNotesExact(): Promise<void> {
    await checkout('int-test050')
    await commit('feat(api): add endpoint')
    await commit('fix: null pointer\n\nCloses #12')
    await commit('perf: faster parsing')
    await commit('docs: readme')
    await commit('chore: cleanup')
    await commit('revert: feat(api): add endpoint\n\nThis reverts commit 1234567.')
    await commit('feat(api)!: drop v1\n\nBREAKING CHANGE: v1 endpoints removed')
  }

  // exact notes text with the built-in types. Hashes, date and repository URL are normalized
  it('notes-exact', async () => {
    await commitNotesExact()

    const release = await runReleaseGen()

    expect(release.version).toBe('1.0.0')
    expect(TestHelper.normalizeNotes(release.notes)).toBe(`## [1.0.0]({repo}/compare/v0.5.0...v1.0.0) ({date})

### ⚠ BREAKING CHANGES

* **api:** v1 endpoints removed

### Features

* **api:** add endpoint ([{hash}]({repo}/commit/{hash}))
* **api:** drop v1 ([{hash}]({repo}/commit/{hash}))

### Bug Fixes

* null pointer ([{hash}]({repo}/commit/{hash})), closes [#12]({repo}/issues/12)

### Performance

* faster parsing ([{hash}]({repo}/commit/{hash}))

### Reverts

* feat(api): add endpoint ([{hash}]({repo}/commit/{hash}))

### Documentation

* readme ([{hash}]({repo}/commit/{hash}))

### Miscellaneous

* cleanup ([{hash}]({repo}/commit/{hash}))
`)
  })

  // exact notes text of semantic-release: CHANGELOG.md files of its users continue from it
  it('notes-exact-semantic-release', async () => {
    await commitNotesExact()

    const release = await runReleaseGen({ releasePlugins: SEMANTIC_RELEASE_PLUGINS })

    expect(release.version).toBe('1.0.0')
    expect(TestHelper.normalizeNotes(release.notes)).toBe(`## [1.0.0]({repo}/compare/v0.5.0...v1.0.0) ({date})

### ⚠ BREAKING CHANGES

* **api:** v1 endpoints removed

### Features

* **api:** add endpoint ([{hash}]({repo}/commit/{hash}))
* **api:** drop v1 ([{hash}]({repo}/commit/{hash}))

### Bug Fixes

* null pointer ([{hash}]({repo}/commit/{hash})), closes [#12]({repo}/issues/12)

### Performance Improvements

* faster parsing ([{hash}]({repo}/commit/{hash}))

### Reverts

* feat(api): add endpoint ([{hash}]({repo}/commit/{hash}))
`)
  })

  it('notes-first-release', async () => {
    await checkout('bare-tags') // tag 0.9.0 does not match the default tag format, so there is no previous release
    await commit('fix: only')

    const release = await runReleaseGen({ releasePlugins: SEMANTIC_RELEASE_PLUGINS })

    expect(release.version).toBe('1.0.0')
    expect(TestHelper.normalizeNotes(release.notes)).toBe(`## 1.0.0 ({date})

### Features

* bare-tags ([{hash}]({repo}/commit/{hash}))

### Bug Fixes

* only ([{hash}]({repo}/commit/{hash}))
`)
  })

  // same configuration via release_plugins input: preset defaults to conventionalcommits,
  // default plugins (github) and unsupported plugins (changelog) are skipped
  it('release-plugins-input', async () => {
    await checkout('int-test050')
    await commit('misc: minor improvements')
    await commit('fix: bug fix')
    const releasePlugins = [
      ['@semantic-release/commit-analyzer', {
        releaseRules: [{ type: 'misc', release: 'patch' }]
      }],
      ['@semantic-release/release-notes-generator', {
        presetConfig: {
          types: [
            { type: 'fix', section: 'Bug Fixes' },
            { type: 'misc', section: 'Miscellaneous' }
          ]
        }
      }],
      '@semantic-release/github',
      '@semantic-release/changelog'
    ]

    const release = await runReleaseGen({ releasePlugins })

    expect(release.version).toBe('0.5.1')
    expect(release.notes).toContain('### Bug Fixes')
    expect(release.notes).toContain('### Miscellaneous')
  })
})
