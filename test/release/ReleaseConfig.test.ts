import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { convertTypes, loadLegacyConfig, parsePlugins, SEMANTIC_RELEASE_TYPES } from '../../src/release/ReleaseConfig.js'

describe('ReleaseConfig', () => {
  describe('parsePlugins', () => {
    it('should take the options of the two supported plugins', () => {
      const { analyzer, notesGenerator } = parsePlugins([
        ['@semantic-release/commit-analyzer', { releaseRules: [{ type: 'docs', release: 'patch' }] }],
        ['@semantic-release/release-notes-generator', { preset: 'conventionalcommits', presetConfig: { types: [] } }]
      ])

      expect(analyzer).toEqual({ releaseRules: [{ type: 'docs', release: 'patch' }] })
      expect(notesGenerator).toEqual({ preset: 'conventionalcommits', presetConfig: { types: [] } })
    })

    it('should skip default plugins silently and warn about others', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const { analyzer } = parsePlugins(['@semantic-release/commit-analyzer', '@semantic-release/npm', '@semantic-release/github', '@semantic-release/git'])

      expect(analyzer).toEqual({})
      expect(warn).toHaveBeenCalledOnce()
      expect(warn).toHaveBeenCalledWith('Plugin "@semantic-release/git" is not supported by in "release-gen" action, skipping it')
      warn.mockRestore()
    })

    it('should reject a preset other than conventionalcommits', () => {
      expect(() => parsePlugins([['@semantic-release/commit-analyzer', { preset: 'angular' }]]))
        .toThrow('Starting from v4 (Feb 1, 2026) only "conventionalcommits" preset supported. Encountered "angular"')
    })
  })

  describe('convertTypes', () => {
    it('should give the semantic-release defaults to the preset types, a hidden type has no section', () => {
      const { types, rules } = convertTypes([], SEMANTIC_RELEASE_TYPES)

      expect(types).toMatchObject({
        feat: { release: 'minor', section: 'Features' },
        fix: { release: 'patch', section: 'Bug Fixes' },
        perf: { release: 'patch', section: 'Performance Improvements' },
        revert: { release: 'patch', section: 'Reverts' },
        docs: { release: false },
        chore: { release: false }
      })
      expect(types['docs']).not.toHaveProperty('section')
      expect(rules).toEqual([])
    })

    it('should keep the default releases of types missing in a custom list, w/o section', () => {
      const { types } = convertTypes([], [{ type: 'misc', section: 'Misc' }])

      expect(types).toEqual({
        misc: { release: false, section: 'Misc' },
        feat: { release: 'minor' },
        fix: { release: 'patch' },
        perf: { release: 'patch' },
        revert: { release: 'patch' }
      })
    })

    it('should apply release rules by type, null as false', () => {
      const { types } = convertTypes([
        { type: 'docs', release: 'patch' },
        { type: 'perf', release: false },
        { type: 'feat', release: null }
      ], SEMANTIC_RELEASE_TYPES)

      expect(types).toMatchObject({ docs: { release: 'patch' }, perf: { release: false, section: 'Performance Improvements' }, feat: { release: false } })
    })

    it('should turn release rules by scope into rules', () => {
      const { rules } = convertTypes([
        { type: 'style', scope: 'css', release: 'patch' },
        { scope: 'no-release', release: false }
      ], SEMANTIC_RELEASE_TYPES)

      expect(rules).toEqual([{ type: 'style', scope: 'css', release: 'patch' }, { scope: 'no-release', release: false }])
    })

    it.each([
      [{ subject: '*security*', release: 'major' }],
      [{ breaking: true, release: 'major' }],
      [{ type: 'fix', scope: 'core*', release: 'minor' }],
      [{ release: 'patch' }],
    ])('should reject the release rule %j', (rule) => {
      expect(() => convertTypes([rule as never], SEMANTIC_RELEASE_TYPES)).toThrow(`Release rule ${JSON.stringify(rule)} is not supported`)
    })
  })

  describe('loadLegacyConfig', () => {
    let dir: string

    beforeEach(() => {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-config-'))
    })

    afterEach(() => {
      fs.rmSync(dir, { recursive: true, force: true })
    })

    it('should give an empty layer and the origin URL w/o a config file', async () => {
      const config = await loadLegacyConfig(dir, {}, 'https://github.com/my-company/my-repo.git')

      expect(config).toEqual({ layer: {}, repositoryUrl: 'https://github.com/my-company/my-repo.git', sources: [] })
    })

    it('should read .releaserc.json, inputs win over the file', async () => {
      fs.writeFileSync(path.join(dir, '.releaserc.json'), JSON.stringify({
        branches: 'main',
        tagFormat: '${version}',
        repositoryUrl: 'https://github.com/my-company/my-repo',
        plugins: [['@semantic-release/release-notes-generator', { presetConfig: { types: [{ type: 'misc', section: 'Misc' }] } }]]
      }))

      const fromFile = await loadLegacyConfig(dir, {}, '')
      const overridden = await loadLegacyConfig(dir, { branches: ['next'], plugins: [] }, '')

      expect(fromFile.repositoryUrl).toBe('https://github.com/my-company/my-repo')
      expect(fromFile.sources).toEqual(['.releaserc.json'])
      expect(overridden.sources).toEqual(['.releaserc.json', 'release_branches input', 'release_plugins input'])
      expect(fromFile.layer).toMatchObject({ branches: ['main'], tagFormat: '${version}', rules: [] })
      // plugin options replace the types whole: the built-in types the old config lacks are removed by the layer
      expect(fromFile.layer.types).toMatchObject({ misc: { release: false, section: 'Misc' }, feat: { release: 'minor', section: false }, docs: false, build: false })
      expect(overridden.layer).toEqual({ branches: ['next'], tagFormat: '${version}' })
    })

    it('should leave the types alone when the plugins have no options', async () => {
      fs.writeFileSync(path.join(dir, '.releaserc.json'), JSON.stringify({
        plugins: ['@semantic-release/commit-analyzer', '@semantic-release/release-notes-generator']
      }))

      expect((await loadLegacyConfig(dir, {}, 'origin')).layer).toEqual({})
    })

    it('should take the repository URL from package.json before the origin', async () => {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ repository: { url: 'git+https://github.com/my-company/my-repo.git' } }))

      expect((await loadLegacyConfig(dir, {}, 'origin')).repositoryUrl).toBe('git+https://github.com/my-company/my-repo.git')
    })

    it('should fail w/o any repository URL', async () => {
      await expect(loadLegacyConfig(dir, {}, '')).rejects.toThrow('Repository URL not found')
    })

    it('should fail on an invalid config file', async () => {
      fs.writeFileSync(path.join(dir, '.releaserc.json'), '{')

      await expect(loadLegacyConfig(dir, {}, 'origin')).rejects.toThrow('Failed to parse')
    })
  })
})
