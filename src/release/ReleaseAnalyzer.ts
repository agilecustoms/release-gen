import micromatch from 'micromatch'
import { RELEASE_TYPES, type ReleaseType } from '../model.js'
import type { ParsedCommit } from './CommitParser.js'
import type { ReleaseRule } from './ReleaseConfig.js'

/** Default rules of @semantic-release/commit-analyzer that apply to conventional commits */
const DEFAULT_RULES: ReleaseRule[] = [
  { breaking: true, release: 'major' },
  { revert: true, release: 'patch' },
  { type: 'feat', release: 'minor' },
  { type: 'fix', release: 'patch' },
  { type: 'perf', release: 'patch' },
  { type: 'FEAT', release: 'minor' },
  { type: 'FIX', release: 'patch' },
]

/**
 * Release type a commit calls for: the highest among the custom rules it matches,
 * default rules apply only when no custom rule matches (a custom rule with `release: false` disables the type)
 */
export function analyzeCommit(commit: ParsedCommit, customRules?: ReleaseRule[]): ReleaseType | null {
  const custom = customRules ? matchRules(commit, customRules) : undefined
  const type = custom === undefined ? matchRules(commit, DEFAULT_RULES) : custom
  return type || null
}

/** The higher of two release types */
export function higherReleaseType(a: ReleaseType | null, b: ReleaseType | null): ReleaseType | null {
  if (!a || !b) {
    return a || b
  }
  return RELEASE_TYPES.indexOf(a) < RELEASE_TYPES.indexOf(b) ? a : b
}

/**
 * Commits w/o the reverted ones and their reverts: a revert (`This reverts commit <hash>.`) that matches a later
 * (older) commit by header and hash removes both, the order of the others is kept
 */
export function filterReverted(commits: ParsedCommit[]): ParsedCommit[] {
  const result: ParsedCommit[] = []
  let held: ParsedCommit[] = []
  let heldReverts = 0
  for (const commit of commits) {
    const revert = held.find(h => h.revert && isReverted(commit, h))
    if (revert) {
      held.splice(held.indexOf(revert), 1)
      heldReverts--
    } else if (commit.revert) {
      held.push(commit)
      heldReverts++
    } else if (heldReverts > 0) {
      held.push(commit)
    } else {
      result.push(...held, commit)
      held = []
    }
  }
  result.push(...held)
  return result
}

function isReverted(commit: ParsedCommit, revert: ParsedCommit): boolean {
  return commit.header.trim() === revert.revert!.header?.trim() && commit.hash.trim() === revert.revert!.hash?.trim()
}

/** The highest release of the rules the commit matches, undefined if it matches none */
function matchRules(commit: ParsedCommit, rules: ReleaseRule[]): ReleaseType | false | null | undefined {
  let result: ReleaseType | false | null | undefined = undefined
  for (const rule of rules) {
    if (!matches(commit, rule)) {
      continue
    }
    if (!result || rank(rule.release) < rank(result)) {
      result = rule.release
    }
    if (result === 'major') {
      break
    }
  }
  return result
}

function matches(commit: ParsedCommit, { breaking, revert, release: _, ...fields }: ReleaseRule): boolean {
  if (breaking && commit.notes.length === 0) {
    return false
  }
  if (revert && !commit.revert) {
    return false
  }
  return Object.entries(fields).every(([field, expected]) => {
    const actual = (commit as unknown as Record<string, unknown>)[field]
    if (typeof expected === 'string' && typeof actual === 'string') {
      return micromatch.isMatch(actual, expected)
    }
    return actual === expected
  })
}

function rank(release: ReleaseType | false | null): number {
  return release ? RELEASE_TYPES.indexOf(release) : -1
}
