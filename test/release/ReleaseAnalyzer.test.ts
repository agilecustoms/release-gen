import { describe, expect, it } from 'vitest'
import { type CommitTypeSpec, DEFAULT_CONFIG, type Rule } from '../../src/config/Config.js'
import type { ReleaseType } from '../../src/model.js'
import { CommitParser, type ParsedCommit } from '../../src/release/CommitParser.js'
import { type AnalyzerConfig, analyzeCommit, filterReverted, higherReleaseType } from '../../src/release/ReleaseAnalyzer.js'

const parser = new CommitParser(['closes'])

function commit(message: string, hash = 'abcdef1234567890abcdef1234567890abcdef12'): ParsedCommit {
  return parser.parse({ hash, committerDate: '2026-12-16T10:00:00Z', message })
}

function config(types: Record<string, CommitTypeSpec> = {}, rules: Rule[] = [], breaking: ReleaseType = 'major'): AnalyzerConfig {
  return { types: { ...DEFAULT_CONFIG.types, ...types }, rules, breaking }
}

describe('ReleaseAnalyzer', () => {
  describe('analyzeCommit with the built-in types', () => {
    it.each([
      ['feat: x', 'minor'],
      ['fix: x', 'patch'],
      ['perf: x', 'patch'],
      ['docs: x', 'patch'],
      ['chore: x', 'patch'],
      ['FIX: x', 'patch'],
      ['feat!: x', 'major'],
      ['fix: x\n\nBREAKING CHANGE: y', 'major'],
      ['revert: feat: x\n\nThis reverts commit 1234567.', 'patch'],
      ['Revert "feat: x"\n\nThis reverts commit 1234567.', 'patch'],
      ['foo: x', null],
      ['not conventional', null],
    ])('%s -> %s', (message, expected) => {
      expect(analyzeCommit(commit(message), DEFAULT_CONFIG)).toBe(expected)
    })
  })

  describe('analyzeCommit with custom types and rules', () => {
    it('should give no release to a type with release false', () => {
      expect(analyzeCommit(commit('perf: x'), config({ perf: { release: false } }))).toBeNull()
    })

    it('should release a breaking change as breaking says, whatever the type', () => {
      expect(analyzeCommit(commit('perf!: x'), config({ perf: { release: false } }, [], 'minor'))).toBe('minor')
      expect(analyzeCommit(commit('plain\n\nBREAKING CHANGE: y'), config({}, [], 'patch'))).toBe('patch')
    })

    it('should take the release of a matching rule instead of the one of the type', () => {
      const rules: Rule[] = [{ scope: 'deps', release: 'minor' }, { type: 'fix', scope: 'ui', release: false }]

      expect(analyzeCommit(commit('build(deps): x'), config({}, rules))).toBe('minor')
      expect(analyzeCommit(commit('chore(deps): x'), config({}, rules))).toBe('minor')
      expect(analyzeCommit(commit('build(other): x'), config({}, rules))).toBe('patch')
      expect(analyzeCommit(commit('fix(ui): x'), config({}, rules))).toBeNull()
      expect(analyzeCommit(commit('feat(ui): x'), config({}, rules))).toBe('minor')
    })

    it('should take the highest release of the matching rules', () => {
      const rules: Rule[] = [{ scope: 'deps', release: false }, { type: 'build', scope: 'deps', release: 'minor' }]

      expect(analyzeCommit(commit('build(deps): x'), config({}, rules))).toBe('minor')
    })

    it('should match the scope exactly, not as a glob', () => {
      expect(analyzeCommit(commit('fix(core-api): x'), config({}, [{ scope: 'core*', release: 'minor' }]))).toBe('patch')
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
