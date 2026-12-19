import { beforeAll, beforeEach, afterEach, expect, describe, it } from 'vitest'
import { SEMANTIC_RELEASE_PLUGINS, TestHelper } from './TestHelper.js'

const helper = new TestHelper('notes-corpus')

/**
 * Commit messages with the corner cases of conventional commits parsing: notes, references, reverts, odd headers.
 * Expected notes are what semantic-release (commit-analyzer, release-notes-generator, conventionalcommits preset)
 * produced for them, so release-gen stays a drop-in replacement
 */
const COMMITS = [
  'feat(api): add endpoint',
  'fix: null pointer\n\nCloses #12',
  'fix(core): handle (parens) in subject',
  'feat!: drop legacy',
  'feat(api)!: drop v1\n\nBREAKING CHANGE: v1 endpoints removed\nsecond line of note\n\nRefs #3',
  'chore: bump\n\nBREAKING-CHANGE: config renamed',
  'fix: multi paragraph\n\nFirst paragraph.\n\nSecond paragraph with #45 reference and fixes owner/repo#7.',
  'revert: "feat(api): add endpoint"\n\nThis reverts commit abcdef1234567.',
  'Revert "feat: old thing"\n\nThis reverts commit 1111111.',
  'perf: faster',
  'docs: readme',
  'style: fmt',
  'Merge pull request #99 from x/y\n\nfeat: squashed title',
  'fix: trailing spaces   \n\n  ',
  'feat: with url https://example.com/issues/5 in subject\n\nsee https://github.com/o/r/issues/8',
  'fix(deps): bump lodash from 4.17.20 to 4.17.21',
  'feat: unicode émoji 🚀 subject',
  'fix: Closes #1, #2, closes #3',
  'FIX: uppercase type',
  'feat(scope with space): odd scope',
  'fix: colon: in subject: more',
  'fix:no space after colon',
  'feat: footer trailer\n\nSigned-off-by: Someone <s@e.com>\nCo-authored-by: X <x@y.z>',
  'fix: inline mention\n\nThis is body. BREAKING CHANGE: inline mention',
  'fix: note with asterisk\n\n* BREAKING CHANGE: starred note',
  'fix: gpg\n\ngpg: Signature made Tue\nbody after gpg',
  '',
  'feat: hash-like #abc and v1.2.3',
  'fix(a,b): multiple scopes',
  'fix: issue prefix other gh-12 and JIRA-123',
  'fix: body then note then refs\n\nbody line\n\nBREAKING CHANGE: first\nmore note\nfixes #77\nnot note anymore',
  'feat: windows newlines\r\n\r\nbody\r\n\r\nCloses #5\r\n'
]

describe('notes-corpus', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const checkout = helper.checkout.bind(helper)
  const commit = helper.commit.bind(helper)
  const runReleaseGen = helper.runReleaseGen.bind(helper)

  async function commitCorpus(): Promise<void> {
    await checkout('int-test050') // latest tag v0.5.0
    for (const message of COMMITS) {
      await commit(message)
    }
  }

  // a breaking commit of a hidden type is the one known difference: semantic-release shows it under the section
  // of the hidden type (Miscellaneous Chores), release-gen under the type name (chore)
  it('semantic-release-defaults', async () => {
    await commitCorpus()

    const release = await runReleaseGen({ releasePlugins: SEMANTIC_RELEASE_PLUGINS })

    expect(release.version).toBe('1.0.0')
    expect(TestHelper.normalizeNotes(release.notes)).toBe(`## [1.0.0]({repo}/compare/v0.5.0...v1.0.0) ({date})

### ⚠ BREAKING CHANGES

* first
more note
* starred note
* config renamed
* **api:** v1 endpoints removed
second line of note
* drop legacy

### chore

* bump ([{hash}]({repo}/commit/{hash}))

### Features

* **api:** add endpoint ([{hash}]({repo}/commit/{hash}))
* **api:** drop v1 ([{hash}]({repo}/commit/{hash})), closes [#3]({repo}/issues/3)
* drop legacy ([{hash}]({repo}/commit/{hash}))
* footer trailer ([{hash}]({repo}/commit/{hash}))
* hash-like [#abc]({repo}/issues/abc) and v1.2.3 ([{hash}]({repo}/commit/{hash}))
* **scope with space:** odd scope ([{hash}]({repo}/commit/{hash}))
* unicode émoji 🚀 subject ([{hash}]({repo}/commit/{hash}))
* windows newlines ([{hash}]({repo}/commit/{hash})), closes [#5]({repo}/issues/5)
* with url https://example.com/issues/5 in subject ([{hash}]({repo}/commit/{hash}))

### Bug Fixes

* **a,b:** multiple scopes ([{hash}]({repo}/commit/{hash}))
* body then note then refs ([{hash}]({repo}/commit/{hash})), closes [#77]({repo}/issues/77)
* Closes [#1]({repo}/issues/1), [#2]({repo}/issues/2), closes [#3]({repo}/issues/3) ([{hash}]({repo}/commit/{hash}))
* colon: in subject: more ([{hash}]({repo}/commit/{hash}))
* **core:** handle (parens) in subject ([{hash}]({repo}/commit/{hash}))
* **deps:** bump lodash from 4.17.20 to 4.17.21 ([{hash}]({repo}/commit/{hash}))
* gpg ([{hash}]({repo}/commit/{hash}))
* inline mention ([{hash}]({repo}/commit/{hash}))
* issue prefix other gh-12 and JIRA-123 ([{hash}]({repo}/commit/{hash}))
* multi paragraph ([{hash}]({repo}/commit/{hash}))
* note with asterisk ([{hash}]({repo}/commit/{hash}))
* null pointer ([{hash}]({repo}/commit/{hash})), closes [#12]({repo}/issues/12)
* trailing spaces ([{hash}]({repo}/commit/{hash}))
* uppercase type ([{hash}]({repo}/commit/{hash}))

### Performance Improvements

* faster ([{hash}]({repo}/commit/{hash}))

### Reverts

* "feat(api): add endpoint" ([{hash}]({repo}/commit/{hash}))
* Revert "feat: old thing" ([{hash}]({repo}/commit/{hash}))
`)
  })

  // release rules and sections as agilecustoms repos configure them: docs releases a patch, perf hidden
  it('custom-config', async () => {
    await commitCorpus()
    const releasePlugins = [
      ['@semantic-release/commit-analyzer', {
        releaseRules: [
          { type: 'docs', release: 'patch' },
          { type: 'perf', release: false },
          { type: 'style', scope: 'css', release: 'patch' }
        ]
      }],
      ['@semantic-release/release-notes-generator', {
        presetConfig: {
          types: [
            { type: 'feat', section: 'Features' },
            { type: 'fix', section: 'Bug Fixes' },
            { type: 'docs', section: 'Documentation' },
            { type: 'perf', section: 'Performance', hidden: true }
          ]
        }
      }]
    ]

    const release = await runReleaseGen({ releasePlugins })

    expect(release.version).toBe('1.0.0')
    expect(TestHelper.normalizeNotes(release.notes)).toBe(`## [1.0.0]({repo}/compare/v0.5.0...v1.0.0) ({date})

### ⚠ BREAKING CHANGES

* first
more note
* starred note
* config renamed
* **api:** v1 endpoints removed
second line of note
* drop legacy

### chore

* bump ([{hash}]({repo}/commit/{hash}))

### Features

* **api:** add endpoint ([{hash}]({repo}/commit/{hash}))
* **api:** drop v1 ([{hash}]({repo}/commit/{hash})), closes [#3]({repo}/issues/3)
* drop legacy ([{hash}]({repo}/commit/{hash}))
* footer trailer ([{hash}]({repo}/commit/{hash}))
* hash-like [#abc]({repo}/issues/abc) and v1.2.3 ([{hash}]({repo}/commit/{hash}))
* **scope with space:** odd scope ([{hash}]({repo}/commit/{hash}))
* unicode émoji 🚀 subject ([{hash}]({repo}/commit/{hash}))
* windows newlines ([{hash}]({repo}/commit/{hash})), closes [#5]({repo}/issues/5)
* with url https://example.com/issues/5 in subject ([{hash}]({repo}/commit/{hash}))

### Bug Fixes

* **a,b:** multiple scopes ([{hash}]({repo}/commit/{hash}))
* body then note then refs ([{hash}]({repo}/commit/{hash})), closes [#77]({repo}/issues/77)
* Closes [#1]({repo}/issues/1), [#2]({repo}/issues/2), closes [#3]({repo}/issues/3) ([{hash}]({repo}/commit/{hash}))
* colon: in subject: more ([{hash}]({repo}/commit/{hash}))
* **core:** handle (parens) in subject ([{hash}]({repo}/commit/{hash}))
* **deps:** bump lodash from 4.17.20 to 4.17.21 ([{hash}]({repo}/commit/{hash}))
* gpg ([{hash}]({repo}/commit/{hash}))
* inline mention ([{hash}]({repo}/commit/{hash}))
* issue prefix other gh-12 and JIRA-123 ([{hash}]({repo}/commit/{hash}))
* multi paragraph ([{hash}]({repo}/commit/{hash}))
* note with asterisk ([{hash}]({repo}/commit/{hash}))
* null pointer ([{hash}]({repo}/commit/{hash})), closes [#12]({repo}/issues/12)
* trailing spaces ([{hash}]({repo}/commit/{hash}))
* uppercase type ([{hash}]({repo}/commit/{hash}))

### Documentation

* readme ([{hash}]({repo}/commit/{hash}))
`)
  })
})
