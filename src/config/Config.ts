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

/** Changelog file and its first line (empty: none) */
export type Changelog = {
  file: string
  title: string
}

/** Release configuration of a repository, see docs/configuration.md of agilecustoms/release */
export type Config = {
  branches: BranchSpec[]
  types: Record<string, CommitTypeSpec>
  rules: Rule[]
  breaking: ReleaseType
  tagFormat: string
  floatingTags: boolean
  changelog: Changelog | false
  // read by agilecustoms/release from the config output, not by release-gen
  devBranchPrefix: string // empty: any branch
  releaseGh: boolean
  updateVersionInManifest: boolean
}

/** A type in a layer: the fields it sets. `section: false` removes the section of the layers below */
export type CommitTypeLayer = {
  release?: ReleaseType | false
  section?: string | false
}

/** One layer of the configuration: only the keys it sets. `false` removes a type, a partial changelog keeps the rest */
export type ConfigLayer = Partial<Omit<Config, 'types' | 'changelog'>> & {
  types?: Record<string, CommitTypeLayer | false>
  changelog?: Partial<Changelog> | false
}

const MISCELLANEOUS = 'Miscellaneous'

/** Built-in types: sections appear in the release notes in this order */
export const DEFAULT_TYPES: Record<string, CommitTypeSpec> = {
  feat: { release: 'minor', section: 'Features' },
  fix: { release: 'patch', section: 'Bug Fixes' },
  perf: { release: 'patch', section: 'Performance' },
  revert: { release: 'patch', section: 'Reverts' },
  build: { release: 'patch', section: 'Build System' },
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

export const DEFAULT_CHANGELOG: Changelog = { file: 'CHANGELOG.md', title: '# Changelog' }

export const DEFAULT_CONFIG: Config = {
  branches: [MAINTENANCE_GLOB, 'main', { name: 'next', prerelease: 'beta' }],
  types: DEFAULT_TYPES,
  rules: [],
  breaking: 'major',
  tagFormat: 'v${version}',
  floatingTags: true,
  changelog: DEFAULT_CHANGELOG,
  devBranchPrefix: 'feature/',
  releaseGh: true,
  updateVersionInManifest: true
}
