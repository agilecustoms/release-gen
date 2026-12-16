import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_BRANCHES, DEFAULT_COMMIT_TYPES, loadReleaseConfig, parsePlugins } from '../../src/release/ReleaseConfig.js'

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

  describe('loadReleaseConfig', () => {
    let dir: string

    beforeEach(() => {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-config-'))
    })

    afterEach(() => {
      fs.rmSync(dir, { recursive: true, force: true })
    })

    it('should use defaults and the origin URL w/o a config file', async () => {
      const config = await loadReleaseConfig(dir, {}, 'https://github.com/my-company/my-repo.git')

      expect(config).toEqual({
        branches: DEFAULT_BRANCHES,
        tagFormat: 'v${version}',
        repositoryUrl: 'https://github.com/my-company/my-repo.git',
        releaseRules: undefined,
        commitTypes: DEFAULT_COMMIT_TYPES,
        linkCompare: undefined,
        linkReferences: undefined
      })
    })

    it('should read .releaserc.json, inputs win over the file', async () => {
      fs.writeFileSync(path.join(dir, '.releaserc.json'), JSON.stringify({
        branches: 'main',
        tagFormat: '${version}',
        repositoryUrl: 'https://github.com/my-company/my-repo',
        plugins: [['@semantic-release/release-notes-generator', { presetConfig: { types: [{ type: 'misc', section: 'Misc' }] }, linkCompare: false }]]
      }))

      const fromFile = await loadReleaseConfig(dir, {}, '')
      const overridden = await loadReleaseConfig(dir, { branches: ['next'], tagFormat: 'r${version}', plugins: [] }, '')

      expect(fromFile).toMatchObject({ branches: ['main'], tagFormat: '${version}', commitTypes: [{ type: 'misc', section: 'Misc' }], linkCompare: false })
      expect(overridden).toMatchObject({ branches: ['next'], tagFormat: 'r${version}', commitTypes: DEFAULT_COMMIT_TYPES })
    })

    it('should take the repository URL from package.json before the origin', async () => {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ repository: { url: 'git+https://github.com/my-company/my-repo.git' } }))

      expect((await loadReleaseConfig(dir, {}, 'origin')).repositoryUrl).toBe('git+https://github.com/my-company/my-repo.git')
    })

    it('should fail w/o any repository URL', async () => {
      await expect(loadReleaseConfig(dir, {}, '')).rejects.toThrow('Repository URL not found')
    })

    it('should fail on an invalid config file', async () => {
      fs.writeFileSync(path.join(dir, '.releaserc.json'), '{')

      await expect(loadReleaseConfig(dir, {}, 'origin')).rejects.toThrow('Failed to parse')
    })
  })
})
