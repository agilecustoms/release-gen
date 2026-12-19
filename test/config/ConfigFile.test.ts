import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../../src/config/Config.js'
import { mergeConfig, parseConfig, toJson, toYaml } from '../../src/config/ConfigFile.js'

describe('ConfigFile', () => {
  describe('parseConfig', () => {
    it('should read every key', () => {
      const layer = parseConfig(`
branches:
  - main
  - { name: next, prerelease: beta, channel: false }
  - { name: legacy, range: 1.x.x, channel: lts }
types:
  feat: { release: minor, section: Features }
  perf: false
  chore: { release: patch }
  style: { section: false }
rules:
  - { type: feat, scope: ui, release: patch }
  - { scope: deps, release: false }
breaking: minor
tag-format: \${version}
floating-tags: false
changelog:
  file: HISTORY.md
dev-branch-prefix: dev/
release-gh: false
update-version-in-manifest: false
`, '.release.yml')

      expect(layer).toEqual({
        branches: ['main', { name: 'next', prerelease: 'beta', channel: false }, { name: 'legacy', range: '1.x.x', channel: 'lts' }],
        types: { feat: { release: 'minor', section: 'Features' }, perf: false, chore: { release: 'patch' }, style: { section: false } },
        rules: [{ type: 'feat', scope: 'ui', release: 'patch' }, { scope: 'deps', release: false }],
        breaking: 'minor',
        tagFormat: '${version}',
        floatingTags: false,
        changelog: { file: 'HISTORY.md' },
        devBranchPrefix: 'dev/',
        releaseGh: false,
        updateVersionInManifest: false
      })
    })

    it('should give an empty layer for an empty document', () => {
      expect(parseConfig('', '.release.yml')).toEqual({})
      expect(parseConfig('# comment only\n', '.release.yml')).toEqual({})
    })

    it('should accept changelog false and an empty title', () => {
      expect(parseConfig('changelog: false', 'x')).toEqual({ changelog: false })
      expect(parseConfig('changelog: { title: "" }', 'x')).toEqual({ changelog: { title: '' } })
    })

    it.each([
      ['foo: 1', 'config input: unknown key "foo", the keys are: branches, types, rules, breaking, tag-format, floating-tags,'
      + ' changelog, dev-branch-prefix, release-gh, update-version-in-manifest'],
      ['branches: main', 'config input: branches: expected a list, got "main"'],
      ['branches: [{ prerelease: beta }]', 'config input: branches[0].name: expected a non-empty string, got nothing'],
      ['branches: [{ name: next, pre: beta }]', 'config input: branches[0]: unknown key "pre", the keys are: name, channel, prerelease, range'],
      ['types: [feat]', 'config input: types: expected a mapping, got ["feat"]'],
      ['types: { feat: minor }', 'config input: types.feat: expected a mapping, got "minor"'],
      ['types: { feat: { release: big } }', 'config input: types.feat.release: expected major, minor, patch or false, got "big"'],
      ['types: { feat: { section: 1 } }', 'config input: types.feat.section: expected a non-empty string, got 1'],
      ['rules: [{ type: feat, release: patch }]', 'config input: rules[0].scope: expected a non-empty string, got nothing'],
      ['rules: [{ scope: ui }]', 'config input: rules[0].release: expected major, minor, patch or false, got nothing'],
      ['breaking: false', 'config input: breaking: expected major, minor, patch, got false'],
      ['tag-format: ""', 'config input: tag-format: expected a non-empty string, got ""'],
      ['tag-format: release', 'config input: tag-format: expected a format with ${version}, got "release"'],
      ['floating-tags: yes', 'config input: floating-tags: expected true or false, got "yes"'],
      ['dev-branch-prefix: 1', 'config input: dev-branch-prefix: expected a non-empty string, got 1'],
      ['release-gh: no', 'config input: release-gh: expected true or false, got "no"'],
      ['update-version-in-manifest: 1', 'config input: update-version-in-manifest: expected true or false, got 1'],
      ['changelog: CHANGELOG.md', 'config input: changelog: expected a mapping, got "CHANGELOG.md"'],
      ['changelog: { path: x }', 'config input: changelog: unknown key "path", the keys are: file, title'],
      ['- a\n- b', 'config input: expected a mapping, got ["a","b"]'],
      ['a: [', 'config input: invalid YAML: '],
    ])('should fail on %j', (text, error) => {
      expect(() => parseConfig(text, 'config input')).toThrow(error)
    })
  })

  describe('mergeConfig', () => {
    it('should take a key from the layer only if it sets it', () => {
      const merged = mergeConfig(DEFAULT_CONFIG, { breaking: 'minor', floatingTags: false }, 'x')

      expect(merged).toEqual({ ...DEFAULT_CONFIG, breaking: 'minor', floatingTags: false })
    })

    it('should merge types per type and field, false removes a type, other keys are replaced whole', () => {
      const merged = mergeConfig(DEFAULT_CONFIG, {
        types: {
          feat: { release: 'major' },
          fix: { section: 'Fixes' },
          docs: { section: false },
          perf: false,
          deps: { release: 'patch', section: 'Dependencies' }
        },
        rules: [{ scope: 'ui', release: 'patch' }],
        branches: ['master']
      }, 'x')

      const expected = {
        ...DEFAULT_CONFIG.types,
        feat: { release: 'major', section: 'Features' },
        fix: { release: 'patch', section: 'Fixes' },
        docs: { release: 'patch' },
        deps: { release: 'patch', section: 'Dependencies' }
      }
      delete expected['perf']
      expect(merged.types).toEqual(expected)
      expect(Object.keys(merged.types).at(-1)).toBe('deps')
      expect(merged.rules).toEqual([{ scope: 'ui', release: 'patch' }])
      expect(merged.branches).toEqual(['master'])
    })

    it('should fail on a new type w/o release', () => {
      expect(() => mergeConfig(DEFAULT_CONFIG, { types: { deps: { section: 'Dependencies' } } }, '.release.yml'))
        .toThrow('.release.yml: types.deps.release: required for a type the layers below don\'t have')
    })

    it('should merge the changelog keys, false disables it and a later layer enables it back with the defaults', () => {
      const withTitle = mergeConfig(DEFAULT_CONFIG, { changelog: { title: '# History' } }, 'x')
      expect(withTitle.changelog).toEqual({ file: 'CHANGELOG.md', title: '# History' })

      const disabled = mergeConfig(withTitle, { changelog: false }, 'x')
      expect(disabled.changelog).toBe(false)

      expect(mergeConfig(disabled, { changelog: { file: 'HISTORY.md' } }, 'x').changelog).toEqual({ file: 'HISTORY.md', title: '# Changelog' })
      expect(mergeConfig(disabled, {}, 'x').changelog).toBe(false)
    })
  })

  describe('toJson', () => {
    it('should give every key with the names of .release.yml, empty rules included', () => {
      const json = JSON.parse(toJson(DEFAULT_CONFIG))

      expect(Object.keys(json)).toEqual(['branches', 'types', 'rules', 'breaking', 'tag-format', 'floating-tags', 'changelog', 'dev-branch-prefix',
        'release-gh', 'update-version-in-manifest'])
      expect(json['rules']).toEqual([])
      expect(json['changelog']).toEqual({ file: 'CHANGELOG.md', title: '# Changelog' })
    })
  })

  describe('toYaml', () => {
    it('should print the config as .release.yml, a type on one line, rules only if any', () => {
      const yaml = toYaml({ ...DEFAULT_CONFIG, types: { feat: { release: 'minor', section: 'Features' } }, changelog: false })

      expect(yaml).toBe(`branches:
  - +([0-9])?(.{+([0-9]),x}).x
  - main
  - name: next
    prerelease: beta
types:
  feat: { release: minor, section: Features }
breaking: major
tag-format: v\${version}
floating-tags: true
changelog: false
dev-branch-prefix: feature/
release-gh: true
update-version-in-manifest: true
`)
      expect(toYaml({ ...DEFAULT_CONFIG, rules: [{ scope: 'ui', release: 'patch' }] })).toContain('rules:\n  - scope: ui\n    release: patch\nbreaking')
    })

    it('should print a layer: only the keys it sets, false types and sections as they are', () => {
      const yaml = toYaml({
        branches: ['main'],
        types: { feat: { release: 'minor', section: false }, docs: false, deps: { release: 'patch', section: 'Dependencies' } },
        changelog: { title: '# History' }
      })

      expect(yaml).toBe(`branches:
  - main
types:
  feat: { release: minor, section: false }
  docs: false
  deps: { release: patch, section: Dependencies }
changelog:
  title: "# History"
`)
      expect(parseConfig(yaml, 'x')).toEqual({
        branches: ['main'],
        types: { feat: { release: 'minor', section: false }, docs: false, deps: { release: 'patch', section: 'Dependencies' } },
        changelog: { title: '# History' }
      })
    })
  })
})
