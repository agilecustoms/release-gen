import { describe, expect, it } from 'vitest'
import { hasOneVersionPlaceholder, isVersionTag, makeTag, parseTagNotes, parseTags } from '../../src/release/Tags.js'

describe('Tags', () => {
  it('should make a tag from the format', () => {
    expect(makeTag('v${version}', '1.2.3')).toBe('v1.2.3')
    expect(makeTag('release-${version}-final', '1.2.3')).toBe('release-1.2.3-final')
  })

  it('should require exactly one version placeholder', () => {
    expect(hasOneVersionPlaceholder('v${version}')).toBe(true)
    expect(hasOneVersionPlaceholder('blah')).toBe(false)
    expect(hasOneVersionPlaceholder('${version}-${version}')).toBe(false)
  })

  it('should tell a version tag in the format from other tags', () => {
    expect(isVersionTag('v1.2.3', 'v${version}')).toBe(true)
    expect(isVersionTag('v2.0.0-beta.1', 'v${version}')).toBe(true)
    expect(isVersionTag('1.2.3', '${version}')).toBe(true)
    expect(isVersionTag('1.2.3', 'v${version}')).toBe(false)
    expect(isVersionTag('v1', 'v${version}')).toBe(false)
    expect(isVersionTag('beta', 'v${version}')).toBe(false)
  })

  describe('parseTags', () => {
    it('should keep the tags in the format that are versions', () => {
      const tags = parseTags(['v1.0.0', 'v1', 'latest', '2.0.0', 'v1.1.0-beta.1'], 'v${version}', new Map())

      expect(tags).toEqual([
        { gitTag: 'v1.0.0', version: '1.0.0', channels: [null] },
        { gitTag: 'v1.1.0-beta.1', version: '1.1.0-beta.1', channels: [null] }
      ])
    })

    it('should match a format with prefix and suffix literally', () => {
      expect(parseTags(['release-1.0.0-final', 'release-1.0.0'], 'release-${version}-final', new Map())).toMatchObject([{ version: '1.0.0' }])
    })

    it('should take the channels of a tag from its note', () => {
      const tags = parseTags(['v1.0.0'], 'v${version}', new Map([['v1.0.0', ['next']]]))

      expect(tags[0]?.channels).toEqual(['next'])
    })
  })

  describe('parseTagNotes', () => {
    it('should map every tag of a commit to the channels of the note', () => {
      const lines = [' (tag: v1.0.0, tag: latest)\t{"channels":["next"]}', ' (tag: v0.9.0)\t', ' (tag: v0.8.0)\tnot json']

      expect(parseTagNotes(lines)).toEqual(new Map([['v1.0.0', ['next']], ['latest', ['next']]]))
    })
  })
})
