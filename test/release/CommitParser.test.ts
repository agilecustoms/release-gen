import { describe, expect, it } from 'vitest'
import { CommitParser, type ParsedCommit } from '../../src/release/CommitParser.js'

const GITHUB_ACTIONS = ['close', 'closes', 'closed', 'fix', 'fixes', 'fixed', 'resolve', 'resolves', 'resolved']

describe('CommitParser', () => {
  const parser = new CommitParser(GITHUB_ACTIONS)

  function parse(message: string): ParsedCommit {
    return parser.parse({ hash: 'abcdef1234567890abcdef1234567890abcdef12', committerDate: '2026-12-16T10:00:00Z', message })
  }

  describe('header', () => {
    it('should parse type, scope and subject', () => {
      const commit = parse('feat(api): add endpoint')

      expect(commit).toMatchObject({ type: 'feat', scope: 'api', subject: 'add endpoint', header: 'feat(api): add endpoint' })
      expect(commit.notes).toEqual([])
    })

    it('should parse type w/o scope', () => {
      expect(parse('fix: null pointer')).toMatchObject({ type: 'fix', scope: null, subject: 'null pointer' })
    })

    it('should leave type null for a non-conventional message', () => {
      expect(parse('test commit')).toMatchObject({ type: null, scope: null, subject: null, header: 'test commit' })
    })

    it('should turn ! into a breaking change note with the subject', () => {
      const commit = parse('feat(api)!: drop v1')

      expect(commit.type).toBe('feat')
      expect(commit.notes).toEqual([{ title: 'BREAKING CHANGE', text: 'drop v1' }])
    })
  })

  describe('body and footer', () => {
    it('should keep the body apart from the breaking change footer', () => {
      const commit = parse('feat!: drop v1\n\nsome details\n\nBREAKING CHANGE: v1 endpoints removed\nmigrate to v2')

      expect(commit.body).toBe('some details')
      expect(commit.footer).toBe('BREAKING CHANGE: v1 endpoints removed\nmigrate to v2')
      expect(commit.notes).toEqual([{ title: 'BREAKING CHANGE', text: 'v1 endpoints removed\nmigrate to v2' }])
    })

    it('should support BREAKING-CHANGE keyword', () => {
      expect(parse('fix: x\n\nBREAKING-CHANGE: y').notes).toEqual([{ title: 'BREAKING-CHANGE', text: 'y' }])
    })

    it('should end a note at a line with references', () => {
      const commit = parse('fix: x\n\nBREAKING CHANGE: y\nCloses #12\nmore')

      expect(commit.notes).toEqual([{ title: 'BREAKING CHANGE', text: 'y' }])
      expect(commit.references).toMatchObject([{ action: 'Closes', prefix: '#', issue: '12' }])
      expect(commit.footer).toBe('BREAKING CHANGE: y\nCloses #12\nmore')
    })

    it('should filter gpg lines', () => {
      expect(parse('fix: x\ngpg: Signature made\n\nbody').body).toBe('body')
    })
  })

  describe('references', () => {
    it('should parse an action and issue in the body', () => {
      const commit = parse('fix: null pointer\n\nCloses #12')

      expect(commit.references).toEqual([{ raw: '#12', action: 'Closes', owner: null, repository: null, prefix: '#', issue: '12' }])
      expect(commit.body).toBeNull()
      expect(commit.footer).toBe('Closes #12')
    })

    it('should parse owner and repository of an issue', () => {
      const [reference] = parse('fix: x\n\nfixes other/repo#5').references

      expect(reference).toMatchObject({ action: 'fixes', owner: 'other', repository: 'repo', issue: '5' })
    })

    it('should parse an issue w/o action in the header', () => {
      expect(parse('fix: null pointer #12').references).toMatchObject([{ action: null, issue: '12' }])
    })

    it('should skip a line with a URL', () => {
      expect(parse('fix: x\n\nsee https://example.com/issues/#12').references).toEqual([])
    })

    it('should drop duplicate references', () => {
      expect(parse('fix: x #12\n\ncloses #12, closes #12').references).toMatchObject([{ action: null, issue: '12' }, { action: 'closes', issue: '12' }])
    })
  })

  describe('revert', () => {
    it('should parse the reverted header and hash', () => {
      const commit = parse('revert: feat(api): add endpoint\n\nThis reverts commit 1234567.')

      expect(commit.revert).toEqual({ header: 'feat(api): add endpoint', hash: '1234567' })
      expect(commit.type).toBe('revert')
    })

    it('should parse the git revert message', () => {
      const commit = parse('Revert "feat(api): add endpoint"\n\nThis reverts commit abcdef1234567890abcdef1234567890abcdef12.')

      expect(commit.revert).toEqual({ header: 'feat(api): add endpoint', hash: 'abcdef1234567890abcdef1234567890abcdef12' })
      expect(commit.type).toBeNull()
    })

    it('should be null w/o the reverts line', () => {
      expect(parse('revert: feat(api): add endpoint').revert).toBeNull()
    })
  })
})
