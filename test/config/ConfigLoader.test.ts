import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../../src/config/Config.js'
import { type ConfigInputs, loadConfig } from '../../src/config/ConfigLoader.js'

const ORIGIN = 'https://github.com/my-company/my-repo.git'
const NO_INPUTS: ConfigInputs = {}

describe('ConfigLoader', () => {
  let dir: string
  let log: string[]
  let warnings: string[]

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-config-'))
    log = []
    warnings = []
    vi.spyOn(console, 'log').mockImplementation((msg: string) => log.push(msg))
    vi.spyOn(console, 'warn').mockImplementation((msg: string) => warnings.push(msg))
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  function write(name: string, content: string): void {
    fs.writeFileSync(path.join(dir, name), content)
  }

  it('should give the built-in defaults w/o any configuration and print them', async () => {
    const config = await loadConfig(dir, NO_INPUTS, ORIGIN)

    expect(config).toEqual({ ...DEFAULT_CONFIG, repositoryUrl: ORIGIN })
    expect(log[0]).toMatch(/^Release configuration \(.release.yml, inputs and defaults merged\):\nbranches:\n/)
    expect(log[0]).toContain('\n  feat: { release: minor, section: Features }\n')
    expect(log[0]).toContain('\ntag-format: v${version}\n')
    expect(warnings).toEqual([])
  })

  it('should fail on .releaserc.json with a hint', async () => {
    write('.releaserc.json', '{}')

    await expect(loadConfig(dir, NO_INPUTS, ORIGIN)).rejects.toThrow('.releaserc.json is not read since release-gen 7: move the configuration to .release.yml')
  })

  it('should layer: config input, .release.yml, inputs', async () => {
    write('.release.yml', 'branches: [master]\ntypes:\n  feat: { release: major }\nchangelog:\n  file: HISTORY.md\n')
    const inputs: ConfigInputs = {
      config: 'branches: [next]\ntypes:\n  feat: { release: patch }\n  deps: { release: patch, section: Dependencies }\nbreaking: minor\n',
      changelogTitle: '# History',
      floatingTags: false
    }

    const config = await loadConfig(dir, inputs, ORIGIN)

    expect(config).toMatchObject({
      branches: ['master'], // .release.yml over the config input
      breaking: 'minor', // config input, nothing above sets it
      floatingTags: false, // input
      changelog: { file: 'HISTORY.md', title: '# History' } // .release.yml and input
    })
    // feat: release from .release.yml, section built-in
    expect(config.types).toMatchObject({ feat: { release: 'major', section: 'Features' }, deps: { release: 'patch' }, fix: { release: 'patch' } })
  })

  it('should take the repository URL from package.json before the origin', async () => {
    write('package.json', JSON.stringify({ repository: { url: 'git+https://github.com/my-company/my-repo.git' } }))

    expect((await loadConfig(dir, NO_INPUTS, ORIGIN)).repositoryUrl).toBe('git+https://github.com/my-company/my-repo.git')
  })

  it('should fail w/o any repository URL', async () => {
    await expect(loadConfig(dir, NO_INPUTS, '')).rejects.toThrow('Repository URL not found')
  })

  it('should take tag-format and changelog false from the inputs', async () => {
    write('.release.yml', 'tag-format: ${version}\n')

    const config = await loadConfig(dir, { tagFormat: 'r${version}', changelogFile: false }, ORIGIN)

    expect(config).toMatchObject({ tagFormat: 'r${version}', changelog: false })
  })

  it('should name the source of an error', async () => {
    write('.release.yml', 'tagFormat: x\n')

    await expect(loadConfig(dir, NO_INPUTS, ORIGIN)).rejects.toThrow('.release.yml: unknown key "tagFormat"')
    await expect(loadConfig(dir, { config: 'branches: main' }, ORIGIN)).rejects.toThrow('config input: branches: expected a list')
    fs.rmSync(path.join(dir, '.release.yml'))
    await expect(loadConfig(dir, { config: 'types: { deps: { section: Deps } }' }, ORIGIN)).rejects.toThrow('config input: types.deps.release: required')
  })
})
