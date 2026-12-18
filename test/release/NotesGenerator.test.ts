import { describe, expect, it } from 'vitest'
import { type CommitTypeSpec, DEFAULT_TYPES } from '../../src/config/Config.js'
import { CommitParser, type ParsedCommit } from '../../src/release/CommitParser.js'
import { generateNotes, type NotesContext } from '../../src/release/NotesGenerator.js'
import { getReferenceActions, parseRepositoryUrl } from '../../src/release/RepositoryUrl.js'

const parser = new CommitParser(getReferenceActions('github.com'))
const REPO = 'https://github.com/my-company/my-repo'
let counter = 0

function commit(message: string): ParsedCommit {
  const hash = String(++counter).repeat(40).slice(0, 40)
  return parser.parse({ hash, committerDate: '2026-12-16T10:00:00Z', message })
}

const CONTEXT: NotesContext = {
  version: '1.0.0',
  previousTag: 'v0.5.0',
  currentTag: 'v1.0.0',
  location: parseRepositoryUrl(REPO),
  date: '2026-12-16'
}

describe('NotesGenerator', () => {
  function notes(commits: ParsedCommit[], context: Partial<NotesContext> = {}, types = DEFAULT_TYPES): string {
    return generateNotes(commits, { ...CONTEXT, ...context }, types)
  }

  it('should render sections in the order of the types with breaking changes first', () => {
    counter = 0
    const commits = [
      commit('feat(api)!: drop v1\n\nBREAKING CHANGE: v1 endpoints removed'),
      commit('chore: cleanup'),
      commit('docs: readme'),
      commit('perf: faster parsing'),
      commit('fix: null pointer\n\nCloses #12'),
      commit('feat(api): add endpoint'),
    ]

    expect(notes(commits)).toBe(`## [1.0.0](${REPO}/compare/v0.5.0...v1.0.0) (2026-12-16)

### ⚠ BREAKING CHANGES

* **api:** v1 endpoints removed

### Features

* **api:** add endpoint ([6666666](${REPO}/commit/${'6'.repeat(40)}))
* **api:** drop v1 ([1111111](${REPO}/commit/${'1'.repeat(40)}))

### Bug Fixes

* null pointer ([5555555](${REPO}/commit/${'5'.repeat(40)})), closes [#12](${REPO}/issues/12)

### Performance

* faster parsing ([4444444](${REPO}/commit/${'4'.repeat(40)}))

### Documentation

* readme ([3333333](${REPO}/commit/${'3'.repeat(40)}))

### Miscellaneous

* cleanup ([2222222](${REPO}/commit/${'2'.repeat(40)}))
`)
  })

  it('should render the header w/o compare link when there is no previous tag', () => {
    expect(notes([commit('fix: x')], { previousTag: undefined })).toMatch(/^## 1\.0\.0 \(2026-12-16\)\n\n### Bug Fixes\n/)
  })

  it('should render plain hashes and references with linkReferences false', () => {
    counter = 0
    const text = notes([commit('fix: x\n\ncloses other/repo#5')], { linkReferences: false })

    expect(text).toContain('* x 1111111, closes other/repo#5\n')
  })

  it('should link an issue of another repository', () => {
    const text = notes([commit('fix: x\n\ncloses other/repo#5')])

    expect(text).toContain(', closes [other/repo#5](https://github.com/other/repo/issues/5)')
  })

  it('should link issues and users in the subject', () => {
    const text = notes([commit('fix: issue #12 by @alice, `@notauser` and @org/team')])

    expect(text).toContain(`* issue [#12](${REPO}/issues/12) by [@alice](https://github.com/alice), \`@notauser\` and @org/team (`)
    expect(text).not.toContain('closes')
  })

  it('should show a type w/o section (under the type name) and a non-conventional commit when breaking', () => {
    const types = { ...DEFAULT_TYPES, docs: { release: 'patch' as const } }
    const text = notes([commit('docs: x\n\nBREAKING CHANGE: y'), commit('plain message\n\nBREAKING CHANGE: z')], {}, types)

    expect(text).toContain('### ⚠ BREAKING CHANGES\n\n* y\n* z\n\n')
    expect(text).toContain('\n### docs\n\n* x (')
    expect(text).toContain('\n* plain message (')
  })

  it('should use custom sections', () => {
    const types: Record<string, CommitTypeSpec> = {
      fix: { release: 'patch', section: 'Bug Fixes' },
      misc: { release: 'patch', section: 'Miscellaneous' },
      feat: { release: 'minor', section: 'Features' }
    }
    const text = notes([commit('feat: a'), commit('misc: b'), commit('fix: c'), commit('docs: d')], {}, types)

    expect(text.split('\n').filter(line => line.startsWith('###'))).toEqual(['### Bug Fixes', '### Miscellaneous', '### Features'])
    expect(text).not.toContain('* d')
  })

  it('should show a revert under Reverts', () => {
    expect(notes([commit('revert: feat: a\n\nThis reverts commit 1234567.')])).toContain('### Reverts\n\n* feat: a (')
  })
})
