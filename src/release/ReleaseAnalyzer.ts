import type { Config } from '../config/Config.js'
import { RELEASE_TYPES, type ReleaseType } from '../model.js'
import type { ParsedCommit } from './CommitParser.js'

export type AnalyzerConfig = Pick<Config, 'types' | 'rules' | 'breaking'>

/**
 * Release type a commit calls for: `breaking` for a breaking change, else the highest release of the rules
 * the commit matches (scope and type), else the release of its type; null when it calls for no release
 */
export function analyzeCommit(commit: ParsedCommit, config: AnalyzerConfig): ReleaseType | null {
  if (commit.notes.length > 0) {
    return config.breaking
  }
  const type = commitType(commit)
  if (type === null) {
    return null
  }
  const matched = config.rules.filter(rule =>
    rule.scope === commit.scope && (rule.type === undefined || rule.type === type))
  if (matched.length > 0) {
    return matched.map(rule => rule.release || null).reduce(higherReleaseType, null)
  }
  return config.types[type]?.release || null
}

/** Type of the commit as a key of `types`: lowercase, `revert` for a revert commit */
export function commitType(commit: ParsedCommit): string | null {
  if (commit.revert) {
    return 'revert'
  }
  return commit.type?.toLowerCase() ?? null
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
