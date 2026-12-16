import { describe, expect, it } from 'vitest'
import { expandBranches, findBranchSpec, normalizeBranches, type RemoteBranch } from '../../src/release/Branches.js'
import type { Tag } from '../../src/release/Tags.js'

function tags(...versions: string[]): Tag[] {
  return versions.map(version => ({ gitTag: `v${version}`, version, channels: [null] }))
}

describe('Branches', () => {
  describe('findBranchSpec', () => {
    it('should find a string spec and an object spec by glob', () => {
      expect(findBranchSpec(['main', { name: '+([0-9]).x.x', channel: 'support' }], '1.x.x')).toEqual({ name: '1.x.x', channel: 'support' })
      expect(findBranchSpec(['main'], 'main')).toEqual({ name: 'main' })
    })

    it('should fail with the branches when not found', () => {
      expect(() => findBranchSpec(['main'], 'int-test050')).toThrow('Branch "int-test050" not found in branches: ["main"]')
    })
  })

  describe('expandBranches', () => {
    it('should keep branches of the remote only, first matching spec wins, ${name} expanded', () => {
      const specs = ['+([0-9])?(.{+([0-9]),x}).x', 'main', 'master', { name: '*', channel: '${name}-channel', prerelease: true }]

      expect(expandBranches(specs, ['main', '1.x.x', 'feature'])).toEqual([
        { name: '1.x.x' },
        { name: 'main' },
        { name: 'feature', channel: 'feature-channel', prerelease: true }
      ])
    })
  })

  describe('normalizeBranches', () => {
    const main: RemoteBranch = { name: 'main', tags: tags('1.1.1', '2.0.0', '3.1.2', '4.0.0') }

    it('should compute maintenance ranges, the major range starts where the minor one ends', () => {
      const branches = [main,
        { name: '1.x.x', tags: tags('1.1.1', '1.2.0', '1.3.0') },
        { name: '1.2.x', range: '1.2.x', tags: tags('1.1.1', '1.2.0', '1.2.1') }
      ]

      expect(normalizeBranches(branches)).toMatchObject([
        { name: '1.2.x', type: 'maintenance', channel: '1.2.x', range: '>=1.2.1 <1.3.0' },
        { name: '1.x.x', type: 'maintenance', channel: '1.x.x', range: '>=1.3.0 <2.0.0' },
        { name: 'main', type: 'release', channel: undefined, range: '>=4.0.0' }
      ])
    })

    it('should bound a release branch by the next one and default its channel to the name', () => {
      const branches = [main, { name: 'next', tags: tags('1.1.1', '2.0.0', '3.1.2', '4.0.0', '5.0.0') }]

      expect(normalizeBranches(branches)).toMatchObject([
        { name: 'main', range: '>=4.0.0 <5.0.0' },
        { name: 'next', channel: 'next', range: '>=5.0.0' }
      ])
    })

    it('should resolve the prerelease id and channel', () => {
      const branches = [main, { name: 'beta', prerelease: true, tags: [] }, { name: 'next', prerelease: 'rc', channel: false, tags: [] }]

      expect(normalizeBranches(branches)).toMatchObject([
        { name: 'main' },
        { name: 'beta', type: 'prerelease', prerelease: 'beta', channel: 'beta' },
        { name: 'next', type: 'prerelease', prerelease: 'rc', channel: undefined }
      ])
    })

    it('should start from 1.0.0 w/o tags', () => {
      expect(normalizeBranches([{ name: 'main', tags: [] }])).toMatchObject([{ range: '>=1.0.0' }])
    })

    it('should fail on an invalid maintenance range', () => {
      expect(() => normalizeBranches([main, { name: 'legacy', range: '1.2', tags: [] }])).toThrow('invalid range "1.2"')
    })

    it('should fail on an invalid prerelease id', () => {
      expect(() => normalizeBranches([main, { name: 'next', prerelease: 'a b', tags: [] }])).toThrow('invalid prerelease id')
    })

    it('should fail w/o a release branch or with more than 3', () => {
      expect(() => normalizeBranches([{ name: '1.x.x', tags: [] }])).toThrow('1 to 3 release branches')
      const four = ['a', 'b', 'c', 'd'].map(name => ({ name, tags: [] }))
      expect(() => normalizeBranches(four)).toThrow('found 4')
    })
  })
})
