import { describe, expect, it } from 'vitest'
import type { ReleaseBranch } from '../../src/release/Branches.js'
import type { Tag } from '../../src/release/Tags.js'
import { findLastRelease, nextVersion } from '../../src/release/VersionCalculator.js'

function tag(version: string, channels: (string | null)[] = [null]): Tag {
  return { gitTag: `v${version}`, version, channels }
}

function release(tags: Tag[]): ReleaseBranch {
  return { name: 'main', type: 'release', channel: undefined, tags, range: '>=1.0.0' }
}

function prerelease(tags: Tag[], channel = 'next', prerelease = 'beta'): ReleaseBranch {
  return { name: 'next', type: 'prerelease', channel, tags, prerelease }
}

describe('VersionCalculator', () => {
  describe('findLastRelease', () => {
    it('should take the highest version', () => {
      expect(findLastRelease(release([tag('1.0.0'), tag('1.10.0'), tag('1.9.0')]))?.version).toBe('1.10.0')
    })

    it('should ignore prereleases on a release branch', () => {
      expect(findLastRelease(release([tag('1.0.0'), tag('2.0.0-beta.1')]))?.version).toBe('1.0.0')
    })

    it('should take a prerelease of the same id and channel on a prerelease branch', () => {
      const branch = prerelease([tag('1.0.0'), tag('2.0.0-beta.1', ['next']), tag('2.0.0-beta.2', ['other']), tag('2.0.0-rc.1', ['next'])])

      expect(findLastRelease(branch)?.version).toBe('2.0.0-beta.1')
    })

    it('should be undefined w/o tags', () => {
      expect(findLastRelease(release([]))).toBeUndefined()
    })
  })

  describe('nextVersion', () => {
    it('should be 1.0.0 for the first release', () => {
      expect(nextVersion(release([]), undefined, 'patch')).toBe('1.0.0')
    })

    it.each([['patch', '1.2.4'], ['minor', '1.3.0'], ['major', '2.0.0']] as const)('should bump %s', (type, expected) => {
      expect(nextVersion(release([]), tag('1.2.3'), type)).toBe(expected)
    })

    it('should be 1.0.0-beta.1 for the first prerelease', () => {
      expect(nextVersion(prerelease([]), undefined, 'minor')).toBe('1.0.0-beta.1')
    })

    it('should start a prerelease from the last release', () => {
      expect(nextVersion(prerelease([tag('1.2.3')]), tag('1.2.3'), 'major')).toBe('2.0.0-beta.1')
    })

    it('should continue a prerelease of the same channel', () => {
      const last = tag('2.0.0-beta.1', ['next'])

      expect(nextVersion(prerelease([tag('1.2.3'), last]), last, 'patch')).toBe('2.0.0-beta.2')
    })

    it('should bump the prerelease when commits call for a higher version', () => {
      const last = tag('1.3.0-beta.1', ['next'])

      expect(nextVersion(prerelease([tag('1.2.3'), last]), last, 'major')).toBe('2.0.0-beta.1')
    })

    it('should start over when the last prerelease is of another channel', () => {
      const branch = prerelease([tag('1.2.3'), tag('2.0.0-beta.1', ['other'])])
      const last = findLastRelease(branch)

      expect(last?.version).toBe('1.2.3')
      expect(nextVersion(branch, last, 'major')).toBe('2.0.0-beta.1')
    })
  })
})
