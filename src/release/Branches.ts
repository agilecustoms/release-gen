import micromatch from 'micromatch'
import semver from 'semver'
import { type BranchObject, type BranchSpec, ReleaseError } from '../model.js'
import type { Tag } from './Tags.js'

export type BranchType = 'maintenance' | 'release' | 'prerelease'

/** Release branch that exists on the remote: spec with the name resolved (glob) and `${name}` expanded */
export type RemoteBranch = BranchObject & { tags: Tag[] }

/** Release branch with its version range, channel and prerelease id resolved */
export type ReleaseBranch = {
  name: string
  type: BranchType
  channel: string | undefined
  tags: Tag[]
  range?: string // versions a maintenance or release branch may release, ex: >=1.2.0 <2.0.0
  prerelease?: string // prerelease id, ex: beta
}

const FIRST_RELEASE = '1.0.0'
const MAINTENANCE_RANGE = /^\d+(?:\.(?:\d+|x))?\.x$/i
const MAJOR_RANGE = /^\d+\.x(?:\.x)?$/i

/** Spec of the current branch: like semantic-release the first spec whose name (glob) matches wins */
export function findBranchSpec(specs: BranchSpec[], branch: string): BranchObject {
  for (const spec of specs) {
    const name = typeof spec === 'string' ? spec : spec.name
    if (micromatch.isMatch(branch, name)) {
      return typeof spec === 'string' ? { name: branch } : { ...spec, name: branch }
    }
  }
  throw new ReleaseError(`Branch "${branch}" not found in branches: ${JSON.stringify(specs)}`)
}

/** Branches of the remote matched by the specs (first matching spec wins), `${name}` in spec strings expanded */
export function expandBranches(specs: BranchSpec[], remoteBranches: string[]): BranchObject[] {
  const unmatched = [...remoteBranches]
  const result: BranchObject[] = []
  for (const spec of specs) {
    const object = typeof spec === 'string' ? { name: spec } : spec
    const matched = micromatch(unmatched, object.name)
    for (const name of matched) {
      unmatched.splice(unmatched.indexOf(name), 1)
      result.push(expandPlaceholders({ ...object, name }))
    }
  }
  return result
}

/** The branch with `${name}` in its string properties (ex: channel) replaced by the branch name */
export function expandPlaceholders(branch: BranchObject): BranchObject {
  const expanded: BranchObject = { ...branch }
  for (const [key, value] of Object.entries(branch)) {
    if (key !== 'name' && typeof value === 'string') {
      expanded[key as 'channel'] = value.replaceAll('${name}', branch.name)
    }
  }
  return expanded
}

/** Ranges and channels of the branches, by branch type, same rules as semantic-release */
export function normalizeBranches(branches: RemoteBranch[]): ReleaseBranch[] {
  const maintenance = branches.filter(isMaintenance)
  const prerelease = branches.filter(isPrerelease)
  const release = branches.filter(branch => !isMaintenance(branch) && !isPrerelease(branch))
  checkBranches(maintenance, prerelease, release)
  return [
    ...normalizeMaintenance(maintenance, release),
    ...normalizeRelease(release),
    ...normalizePrerelease(prerelease)
  ]
}

function isMaintenance({ name, range }: RemoteBranch): boolean {
  return (range !== undefined && range !== false) || MAINTENANCE_RANGE.test(name)
}

function isPrerelease({ prerelease }: RemoteBranch): boolean {
  return prerelease !== undefined && prerelease !== false
}

function checkBranches(maintenance: RemoteBranch[], prerelease: RemoteBranch[], release: RemoteBranch[]): void {
  for (const branch of maintenance) {
    if (branch.range && !MAINTENANCE_RANGE.test(branch.range)) {
      throw new ReleaseError(`Maintenance branch "${branch.name}" has invalid range "${branch.range}", expected N.x.x or N.N.x`)
    }
  }
  for (const branch of prerelease) {
    const preid = branch.prerelease === true ? branch.name : branch.prerelease
    if (!semver.valid(`1.0.0-${preid}.1`)) {
      throw new ReleaseError(`Prerelease branch "${branch.name}" has invalid prerelease id "${preid}"`)
    }
  }
  if (release.length === 0 || release.length > 3) {
    const names = release.map(branch => branch.name)
    throw new ReleaseError(`There must be 1 to 3 release branches (not maintenance, not prerelease), found ${release.length}: ${JSON.stringify(names)}`)
  }
}

function normalizeMaintenance(maintenance: RemoteBranch[], release: RemoteBranch[]): ReleaseBranch[] {
  const withRange = maintenance.map(branch => ({ ...branch, range: branch.range || branch.name }))
  // sorted by the range string, as semantic-release does
  const sorted = withRange.toSorted((a, b) => a.range < b.range ? -1 : a.range > b.range ? 1 : 0)
  return sorted.map((branch, index) => {
    const previous = sorted[index - 1]
    // a major range (1.x.x) after a minor one (1.2.x) starts where the minor one ends
    const maintenanceMin = MAJOR_RANGE.test(branch.range) && previous && !MAJOR_RANGE.test(previous.range)
      ? upperBound(previous.range)
      : lowerBound(branch.range)
    const min = highest(latestVersion(branch.tags) || FIRST_RELEASE, maintenanceMin)
    // first release of the main branch that is not on any maintenance branch
    const mainTags = release[0]?.tags ?? []
    const base = firstVersion(mainTags, sorted) || latestVersion(mainTags) || FIRST_RELEASE
    const max = lowest(base, upperBound(branch.range))
    return {
      name: branch.name,
      type: 'maintenance',
      channel: branch.channel === undefined ? branch.name : branch.channel || undefined,
      tags: branch.tags,
      range: `>=${min} <${max}`
    }
  })
}

function normalizeRelease(release: RemoteBranch[]): ReleaseBranch[] {
  let lastVersion = latestVersion(release[0]!.tags) || FIRST_RELEASE
  return release.map((branch, index) => {
    lastVersion = highest(latestVersion(branch.tags), lastVersion)!
    const next = release[index + 1]
    // the upper bound is the lowest version present on the next branch but not on this one and the previous ones
    const bound = next ? firstVersion(next.tags, release.slice(0, index + 1)) : undefined
    const channel = index === 0 ? branch.channel : branch.channel === undefined ? branch.name : branch.channel
    return {
      name: branch.name,
      type: 'release',
      channel: channel || undefined,
      tags: branch.tags,
      range: `>=${lastVersion}${bound ? ` <${bound}` : ''}`
    }
  })
}

function normalizePrerelease(prerelease: RemoteBranch[]): ReleaseBranch[] {
  return prerelease.map(branch => ({
    name: branch.name,
    type: 'prerelease',
    channel: branch.channel === undefined ? branch.name : branch.channel || undefined,
    tags: branch.tags,
    prerelease: branch.prerelease === true ? branch.name : branch.prerelease as string
  }))
}

export function latestVersion(tags: Tag[], withPrerelease = false): string | undefined {
  return tags.map(tag => tag.version)
    .filter(version => withPrerelease || !semver.prerelease(version))
    .sort(semver.rcompare)[0]
}

/** Lowest version of `tags` above all versions of `lowerBranches`, or the lowest release when they have none */
function firstVersion(tags: Tag[], lowerBranches: RemoteBranch[]): string | undefined {
  const versions = tags.map(tag => tag.version)
  const lowerVersions = lowerBranches.flatMap(branch => branch.tags.map(tag => tag.version)).sort(semver.rcompare)
  const highestLower = lowerVersions[0]
  if (highestLower) {
    return versions.sort(semver.compare).find(version => semver.gt(version, highestLower))
  }
  return versions.filter(version => !semver.prerelease(version)).sort(semver.compare)[0]
}

function lowerBound(range: string): string {
  return semver.minVersion(range)!.version
}

function upperBound(range: string): string {
  // 1.2.x -> >=1.2.0 <1.3.0-0: the upper bound w/o the prerelease marker
  const match = /<(\d+\.\d+\.\d+)(?:-\d+)?$/.exec(semver.validRange(range) ?? '')
  return match![1]!
}

function highest(a: string | undefined, b: string | undefined): string | undefined {
  return a && b ? (semver.gt(a, b) ? a : b) : a || b
}

function lowest(a: string | undefined, b: string | undefined): string | undefined {
  return a && b ? (semver.lt(a, b) ? a : b) : a || b
}
