import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../../src/config/Config.js'
import { type ConfigInputs, loadConfig } from '../../src/config/ConfigLoader.js'

const ORIGIN = 'https://github.com/my-company/my-repo.git'
const NO_INPUTS: ConfigInputs = { legacy: {} }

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

  it('should warn about the old format and print it as .release.yml', async () => {
    write('.releaserc.json', JSON.stringify({
      tagFormat: '${version}',
      plugins: [['@semantic-release/release-notes-generator', { presetConfig: { types: [{ type: 'feat', section: 'New' }, { type: 'docs', hidden: true }] } }]]
    }))

    await loadConfig(dir, { legacy: { branches: ['master'] }, config: 'breaking: minor' }, ORIGIN)

    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatch(/^Deprecated: .releaserc.json, release_branches input \(semantic-release format\) will not be read/)
    expect(warnings[0]).toContain(`(merged over the built-in defaults):
branches:
  - master
types:
  feat: { release: minor, section: New }
  docs: { release: false, section: false }
  fix: { release: patch, section: false }
  perf: { release: patch, section: false }
  revert: { release: patch, section: false }
  build: false
`)
    expect(warnings[0]).toContain('\n  style: false\ntag-format: ${version}\n')
    expect(warnings[0]).not.toContain('breaking') // the config input is not part of the old format
  })

  it('should layer: old format, config input, .release.yml, inputs', async () => {
    write('.releaserc.json', JSON.stringify({ branches: ['master'], tagFormat: 'r${version}' }))
    write('.release.yml', 'types:\n  feat: { release: major }\nchangelog:\n  file: HISTORY.md\n')
    const inputs: ConfigInputs = {
      config: 'types:\n  feat: { release: patch }\n  deps: { release: patch, section: Dependencies }\nbreaking: minor\n',
      changelogTitle: '# History',
      floatingTags: false,
      legacy: { branches: ['next'] }
    }

    const config = await loadConfig(dir, inputs, ORIGIN)

    expect(config).toMatchObject({
      branches: ['next'], // release_branches input over .releaserc.json
      tagFormat: 'r${version}', // .releaserc.json, nothing above sets it
      breaking: 'minor', // config input
      floatingTags: false, // input
      changelog: { file: 'HISTORY.md', title: '# History' } // .release.yml and input
    })
    // feat: release from .release.yml, section built-in
    expect(config.types).toMatchObject({ feat: { release: 'major', section: 'Features' }, deps: { release: 'patch' }, fix: { release: 'patch' } })
  })

  it('should take tag-format and changelog false from the inputs', async () => {
    write('.release.yml', 'tag-format: ${version}\n')

    const config = await loadConfig(dir, { tagFormat: 'r${version}', changelogFile: false, legacy: {} }, ORIGIN)

    expect(config).toMatchObject({ tagFormat: 'r${version}', changelog: false })
  })

  it('should name the source of an error', async () => {
    write('.release.yml', 'tagFormat: x\n')

    await expect(loadConfig(dir, NO_INPUTS, ORIGIN)).rejects.toThrow('.release.yml: unknown key "tagFormat"')
    await expect(loadConfig(dir, { config: 'branches: main', legacy: {} }, ORIGIN)).rejects.toThrow('config input: branches: expected a list')
    fs.rmSync(path.join(dir, '.release.yml'))
    await expect(loadConfig(dir, { config: 'types: { deps: { section: Deps } }', legacy: {} }, ORIGIN)).rejects.toThrow('config input: types.deps.release: required')
  })
})
