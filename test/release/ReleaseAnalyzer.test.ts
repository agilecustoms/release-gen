import { describe, expect, it } from 'vitest'
import { CommitParser, type ParsedCommit } from '../../src/release/CommitParser.js'
import { analyzeCommit, filterReverted, higherReleaseType } from '../../src/release/ReleaseAnalyzer.js'

const parser = new CommitParser(['closes'])

function commit(message: string, hash = 'abcdef1234567890abcdef1234567890abcdef12'): ParsedCommit {
  return parser.parse({ hash, committerDate: '2026-12-16T10:00:00Z', message })
}

describe('ReleaseAnalyzer', () => {
  describe('analyzeCommit with default rules', () => {
    it.each([
      ['feat: x', 'minor'],
      ['fix: x', 'patch'],
      ['perf: x', 'patch'],
      ['feat!: x', 'major'],
      ['fix: x\n\nBREAKING CHANGE: y', 'major'],
      ['revert: feat: x\n\nThis reverts commit 1234567.', 'patch'],
      ['docs: x', null],
      ['chore: x', null],
      ['not conventional', null],
    ])('%s -> %s', (message, expected) => {
      expect(analyzeCommit(commit(message))).toBe(expected)
    })
  })

  describe('analyzeCommit with custom rules', () => {
    it('should disable a type with release false', () => {
      expect(analyzeCommit(commit('perf: x'), [{ type: 'perf', release: false }])).toBeNull()
    })

    it('should add a release for a type', () => {
      expect(analyzeCommit(commit('docs: x'), [{ type: 'docs', release: 'patch' }])).toBe('patch')
    })

    it('should fall back to default rules when no custom rule matches', () => {
      expect(analyzeCommit(commit('feat: x'), [{ type: 'docs', release: 'patch' }])).toBe('minor')
    })

    it('should match scope and subject by glob', () => {
      const rules = [{ type: 'fix', scope: 'core*', release: 'minor' as const }, { subject: '*security*', release: 'major' as const }]

      expect(analyzeCommit(commit('fix(core-api): x'), rules)).toBe('minor')
      expect(analyzeCommit(commit('fix(ui): security patch'), rules)).toBe('major')
      expect(analyzeCommit(commit('fix(ui): x'), rules)).toBe('patch')
    })

    it('should take the highest release of the matching rules', () => {
      const rules = [{ type: 'fix', release: 'patch' as const }, { breaking: true, release: 'major' as const }]

      expect(analyzeCommit(commit('fix!: x'), rules)).toBe('major')
    })
  })

  describe('higherReleaseType', () => {
    it('should rank major over minor over patch', () => {
      expect(higherReleaseType('patch', 'minor')).toBe('minor')
      expect(higherReleaseType('major', 'minor')).toBe('major')
      expect(higherReleaseType(null, 'patch')).toBe('patch')
      expect(higherReleaseType(null, null)).toBeNull()
    })
  })

  describe('filterReverted', () => {
    it('should drop a reverted commit and its revert', () => {
      const reverted = commit('feat: x', 'aaaa')
      const revert = commit('Revert "feat: x"\n\nThis reverts commit aaaa.', 'bbbb')
      const other = commit('fix: y', 'cccc')

      expect(filterReverted([other, revert, reverted])).toEqual([other])
    })

    it('should keep a revert whose commit is not in the list', () => {
      const revert = commit('revert: feat: x\n\nThis reverts commit 1234567.', 'bbbb')
      const other = commit('fix: y', 'cccc')

      expect(filterReverted([revert, other])).toEqual([revert, other])
    })
  })
})
