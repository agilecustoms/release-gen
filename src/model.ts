export const VALID_VERSION_BUMPS = ['', 'default-minor', 'default-patch'] as const
export type VersionBump = typeof VALID_VERSION_BUMPS[number]

export const RELEASE_TYPES = ['major', 'minor', 'patch'] as const
export type ReleaseType = typeof RELEASE_TYPES[number]

/** Release branch as configured in `branches`: name (glob), channel, prerelease id, range */
export type BranchObject = {
  name: string
  channel?: string | false
  prerelease?: boolean | string
  range?: string | false
}
export type BranchSpec = string | BranchObject

export type ReleaseOptions = {
  config?: string // YAML, same schema as .release.yml
  cwd: string
  devRelease?: boolean // only the configuration: no version, no notes, no changelog
  dryRun?: boolean // compute and print the release, write nothing (no changelog, no notes file)
  notesTmpFile: string
  version?: string
  versionBump: VersionBump
}

export type NextRelease = {
  version: string
  gitTag: string
  notes: string
  channel: string | null
}

/** Next release computed from commits, or false if the commits do not call for a release */
export type ReleaseResult = false | (NextRelease & { branch: BranchObject })

export type ReleaseDetails = {
  changelogFile: string // the effective changelog path, empty if the changelog is disabled
  config: string // the effective configuration as JSON, keys of .release.yml
  channel: string
  gitTags: string[]
  notesTmpFile: string
  prerelease: boolean
  tags: string[]
  version: string
}

export class ReleaseError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause })
    this.name = 'ReleaseError'
  }
}
