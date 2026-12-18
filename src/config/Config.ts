import type { BranchSpec, ReleaseType } from '../model.js'

/** Commit type: the version bump it calls for and its section in the release notes (no section: not shown) */
export type CommitTypeSpec = {
  release: ReleaseType | false
  section?: string
}

/** Version bump of the commits with the scope (and type), instead of the release of their type */
export type Rule = {
  type?: string
  scope: string
  release: ReleaseType | false
}

/** Release configuration of a repository, see docs/configuration.md of agilecustoms/release */
export type Config = {
  branches: BranchSpec[]
  types: Record<string, CommitTypeSpec>
  rules: Rule[]
  breaking: ReleaseType
  tagFormat: string
}

const MISCELLANEOUS = 'Miscellaneous'

/** Built-in types: sections appear in the release notes in this order */
export const DEFAULT_TYPES: Record<string, CommitTypeSpec> = {
  feat: { release: 'minor', section: 'Features' },
  fix: { release: 'patch', section: 'Bug Fixes' },
  perf: { release: 'patch', section: 'Performance' },
  revert: { release: 'patch', section: 'Reverts' },
  build: { release: 'patch', section: 'Dependencies update' },
  docs: { release: 'patch', section: 'Documentation' },
  misc: { release: 'patch', section: MISCELLANEOUS },
  // the other standard conventional types: a stray one is still released
  chore: { release: 'patch', section: MISCELLANEOUS },
  refactor: { release: 'patch', section: MISCELLANEOUS },
  test: { release: 'patch', section: MISCELLANEOUS },
  ci: { release: 'patch', section: MISCELLANEOUS },
  style: { release: 'patch', section: MISCELLANEOUS },
}

/** Maintenance branches by name (`1.x.x`, `1.2.x`), the same glob as semantic-release */
export const MAINTENANCE_GLOB = '+([0-9])?(.{+([0-9]),x}).x'

export const DEFAULT_CONFIG: Config = {
  branches: [MAINTENANCE_GLOB, 'main', { name: 'next', prerelease: 'beta' }],
  types: DEFAULT_TYPES,
  rules: [],
  breaking: 'major',
  tagFormat: 'v${version}'
}
