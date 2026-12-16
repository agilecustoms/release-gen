import { afterEach, beforeAll, beforeEach, expect, describe, it } from 'vitest'
import { type Release, TestHelper } from './TestHelper.js'

const helper = new TestHelper('changelog')

const CHANGELOG = 'CHANGELOG.md'
const TITLE = '# Changelog'

// release-gen writes the changelog relative to the workspace, same as the release notes it is built from
describe('changelog', () => {
  beforeAll(helper.beforeAll.bind(helper))
  beforeEach(helper.beforeEach.bind(helper))
  afterEach(helper.afterEach.bind(helper))

  const runFix = helper.runFix.bind(helper)
  const readFile = helper.readFile.bind(helper)
  const writeFile = helper.writeFile.bind(helper)

  it('create', async () => {
    const release: Release = await runFix('int-test050', { changelogFile: CHANGELOG, changelogTitle: TITLE })

    const changelog = await readFile(CHANGELOG)
    expect(changelog).toBe(`${TITLE}\n\n${release.notes.trim()}`)
    expect(changelog).toContain('## [0.5.1]')
    expect(changelog).toContain('### Bug Fixes')
  })

  it('create-no-title', async () => {
    const release: Release = await runFix('int-test050', { changelogFile: CHANGELOG })

    expect(await readFile(CHANGELOG)).toBe(release.notes.trim())
  })

  it('update', async () => {
    await helper.checkout('int-test050')
    await helper.commit('fix: test')
    // old title is replaced, old releases are kept
    const oldReleases = '## [0.5.0](https://example.com/compare/v0.4.0...v0.5.0) (2025-01-01)\n\n### Features\n\n* old feature\n'
    await writeFile(CHANGELOG, `# Old title\n\n${oldReleases}`)

    const release: Release = await helper.runReleaseGen({ changelogFile: CHANGELOG, changelogTitle: TITLE })

    expect(await readFile(CHANGELOG)).toBe(`${TITLE}\n\n${release.notes.trim()}\n\n\n${oldReleases}`)
  })
})
