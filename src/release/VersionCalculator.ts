import semver from 'semver'
import type { ReleaseType } from '../model.js'
import { latestVersion, type ReleaseBranch } from './Branches.js'
import type { Tag } from './Tags.js'

const FIRST_RELEASE = '1.0.0'
const FIRST_PRERELEASE = '1'

/** Highest release of the branch: on a prerelease branch, a prerelease of the same id released to the same channel */
export function findLastRelease(branch: ReleaseBranch): Tag | undefined {
  return branch.tags
    .filter(tag => isReleaseOf(branch, tag))
    .sort((a, b) => semver.rcompare(a.version, b.version))[0]
}

function isReleaseOf(branch: ReleaseBranch, tag: Tag): boolean {
  const prerelease = semver.prerelease(tag.version)
  if (!prerelease) {
    return true
  }
  return branch.type === 'prerelease'
    && prerelease.includes(branch.prerelease!)
    && tag.channels.some(channel => isSameChannel(channel, branch.channel))
}

export function nextVersion(branch: ReleaseBranch, lastRelease: Tag | undefined, type: ReleaseType): string {
  if (!lastRelease) {
    return branch.type === 'prerelease' ? `${FIRST_RELEASE}-${branch.prerelease}.${FIRST_PRERELEASE}` : FIRST_RELEASE
  }
  if (branch.type !== 'prerelease') {
    return semver.inc(lastRelease.version, type)!
  }
  const { major, minor, patch } = semver.parse(lastRelease.version)!
  const continued = semver.prerelease(lastRelease.version)
    && lastRelease.channels.some(channel => isSameChannel(channel, branch.channel))
  if (!continued) {
    return `${semver.inc(`${major}.${minor}.${patch}`, type)}-${branch.prerelease}.${FIRST_PRERELEASE}`
  }
  // next number of the same prerelease, unless commits since the latest tag call for a higher version
  const latest = latestVersion(branch.tags, true)!
  const bumped = `${semver.inc(latest, type)}-${branch.prerelease}.${FIRST_PRERELEASE}`
  const next = semver.inc(lastRelease.version, 'prerelease')!
  return semver.gt(next, bumped) ? next : bumped
}

function isSameChannel(channel: string | null | undefined, other: string | null | undefined): boolean {
  return channel === other || (!channel && !other)
}
