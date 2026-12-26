import type { ExecSyncOptions } from 'child_process'
import type { ExecException } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { expect, inject, type TestContext } from 'vitest'
import type { BranchSpec, NextRelease, ReleaseDetails } from '../../src/model.js'
import { exec } from '../../src/utils.js'

export const TIMEOUT = 120_000 // 2 min

/** The defaults of semantic-release as `types`: tests pinned to its exact output pass them as the config input */
export const SEMANTIC_RELEASE_CONFIG = `
types:
  feat: { release: minor, section: Features }
  feature: { release: false, section: Features }
  fix: { release: patch, section: Bug Fixes }
  perf: { release: patch, section: Performance Improvements }
  revert: { release: patch, section: Reverts }
  docs: { release: false, section: false }
  style: { release: false, section: false }
  chore: { release: false, section: false }
  refactor: { release: false, section: false }
  test: { release: false, section: false }
  build: { release: false, section: false }
  ci: { release: false, section: false }
  misc: false
`
let counter = 0

// branches, changelog, floatingTags, tagFormat are keys of the config input, ahead of `config`
export type TestOptions = {
  // not set: the checked-out branch; undefined: left to .release.yml / defaults
  branches?: ReadonlyArray<BranchSpec> | BranchSpec | undefined
  // undefined: disabled, the default would write CHANGELOG.md in every test; null: left to .release.yml / defaults
  changelogFile?: string | false | null
  changelogTitle?: string
  config?: string // YAML in block style (branches, if any, go in front of it)
  devRelease?: boolean
  dryRun?: boolean
  floatingTags?: boolean
  // a runner w/o git identity (GitHub-hosted): any git commit of release-gen fails with "empty ident name"
  noGitIdentity?: boolean
  tagFormat?: string
  version?: string
  versionBump?: string
}

export type Release = NextRelease & ReleaseDetails

class NodeError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause })
    this.name = 'NodeError'
  }
}

export class TestHelper {
  // built release-gen and local 'origin' repo, see globalSetup.ts
  private readonly ghActionDir = inject('ghActionDir')
  private readonly originDir = inject('originDir')
  private readonly itDir: string

  constructor(itName: string) {
    this.itDir = path.join(inject('tmpDir'), 'git', itName)
  }

  private testName!: string
  private testDir!: string
  private branchName!: string

  public async beforeAll(): Promise<void> {
    await fs.promises.mkdir(this.itDir, { recursive: true })
  }

  public async beforeEach(ctx: TestContext): Promise<void> {
    this.testName = ctx.task.name
    this.testDir = path.join(this.itDir, this.testName)

    // delete (if any) and create a directory for this test
    await fs.promises.rm(this.testDir, { recursive: true, force: true })
    await fs.promises.mkdir(this.testDir)
  }

  public async afterEach(): Promise<void> {
    await fs.promises.rm(this.testDir, { recursive: true, force: true })
  }

  public async checkout(branch: string): Promise<void> {
    this.branchName = branch
    const cwd = this.testDir
    const options: ExecSyncOptions = { cwd, stdio: 'inherit' }
    // file:// URL (not a path): release-notes-generator parses repository URL with `new URL()`
    await exec(`git clone -q --branch ${branch} "file://${this.originDir}" .`, options)
    // w/o user.name and user.email git will fail to commit on CI
    await exec('git config user.name "CI User"', options)
    await exec('git config user.email "ci@example.com"', options)
    await exec('git config commit.gpgsign false', options)
    // copy assets/{testName}/* into the test repo
    const assetsDir = path.resolve(__dirname, 'assets')
    const assetsSrc = path.join(assetsDir, this.testName)
    if (await fs.promises.stat(assetsSrc).then(() => true, () => false)) {
      await fs.promises.cp(assetsSrc, cwd, { recursive: true })
    }
  }

  /** Commit with the message as is (quotes, several paragraphs, empty), on top of a new file */
  public async commit(msg: string): Promise<void> {
    const cwd = this.testDir
    const options: ExecSyncOptions = { cwd, stdio: 'inherit' }
    await fs.promises.writeFile(`${cwd}/test${++counter}.txt`, 'test content', 'utf8')
    await exec('git add .', options)
    const msgFile = path.join(cwd, '.git', 'TEST_COMMIT_MSG')
    await fs.promises.writeFile(msgFile, msg, 'utf8')
    await exec(`git commit --allow-empty-message -F "${msgFile}"`, options)
  }

  public async git(cmd: string): Promise<string> {
    const { stdout } = await exec(`git ${cmd}`, { cwd: this.testDir })
    return stdout.trim()
  }

  public async readFile(name: string): Promise<string | undefined> {
    return fs.promises.readFile(path.join(this.testDir, name), 'utf8').catch(() => undefined)
  }

  public async writeFile(name: string, content: string): Promise<void> {
    await fs.promises.writeFile(path.join(this.testDir, name), content, 'utf8')
  }

  public async runReleaseGen(opts: TestOptions = {}): Promise<Release> {
    const branch = this.branchName
    const cwd = this.testDir
    const env: NodeJS.ProcessEnv = {
      ...process.env,

      // release-gen runs from a different directory, so it uses GITHUB_WORKSPACE to find the repo to release
      // in our case the repo lays deep inside, so need to nudge release-gen to it
      GITHUB_WORKSPACE: cwd,

      // this makes `core.setOutput` to print to stdout instead of file
      GITHUB_OUTPUT: '',

      // semantic-release doesn't look at the checked-out branch, it detects the current CI tool by various env vars,
      // and for each CI tool it has own logic to determine the current branch: env.GITHUB_REF for GH Actions.
      // If not passed, semantic-release uses the current feature branch name, not a branch from the integration test
      // This trick with 'GITHUB_REF' only works for non-PR builds, see node_modules/env-ci/services/github.js
      GITHUB_REF: branch,
    }
    if (!('branches' in opts)) {
      opts.branches = [branch]
    }
    // keys as JSON lines (valid YAML) over the config text, which is in block style
    const keys: string[] = []
    if (opts.branches !== undefined) {
      keys.push(`branches: ${JSON.stringify([opts.branches].flat())}`)
    }
    if (opts.changelogFile === undefined || opts.changelogFile === false) {
      keys.push('changelog: false')
    } else if (opts.changelogFile !== null) {
      keys.push(`changelog: ${JSON.stringify({ file: opts.changelogFile, title: opts.changelogTitle })}`)
    }
    if (opts.floatingTags !== undefined) {
      keys.push(`floating-tags: ${opts.floatingTags}`)
    }
    if (opts.tagFormat) {
      keys.push(`tag-format: ${JSON.stringify(opts.tagFormat)}`)
    }
    const config = keys.map(key => `${key}\n`).join('') + (opts.config ?? '')
    if (config) {
      env['INPUT_CONFIG'] = config
    }
    if (opts.devRelease) {
      env['INPUT_DEV_RELEASE'] = 'true'
    }
    if (opts.dryRun) {
      env['INPUT_DRY_RUN'] = 'true'
    }
    if (opts.version) {
      env['INPUT_VERSION'] = opts.version
    }
    if (opts.versionBump) {
      env['INPUT_VERSION_BUMP'] = opts.versionBump
    }
    if (opts.noGitIdentity) {
      env['GIT_AUTHOR_NAME'] = ''
      env['GIT_COMMITTER_NAME'] = ''
    }
    const notesTmpFile = `/tmp/release-gen-notes-${Math.random().toString(36).slice(2)}`
    env['INPUT_NOTES_TMP_FILE'] = notesTmpFile

    // launch {tmpDir}/gh-action/dist/index.js
    const indexJs = path.join(this.ghActionDir, 'dist', 'index.js')

    const options = {
      env,
      cwd,
      timeout: TIMEOUT,
      maxBuffer: 1024 * 1024 // 1MB buffer size
    }

    let stdout = ''
    let stderr = ''
    try {
      const res = await exec(`node ${indexJs}`, options)
      stdout = res.stdout
      stderr = res.stderr
    } catch (e) {
      // output goes in the message, not to console: '::error::' lines in a CI log become annotations
      const ex = e as ExecException
      throw new NodeError(`Error running release-gen\n${ex.stdout}\n${ex.stderr}`, e)
    }

    // Log stderr if there's any (but don't throw)
    if (stderr) {
      console.warn('stderr output:', stderr)
    }

    // Parse "::set-output" lines into a map
    const outputMap: Record<string, string> = {}
    const regex = /::set-output name=([^:]+)::([^\n]*)/g
    let match
    while ((match = regex.exec(stdout)) !== null) {
      outputMap[match[1]!] = match[2]!
    }

    let notes = ''
    if (fs.existsSync(notesTmpFile)) {
      notes = await fs.promises.readFile(notesTmpFile, 'utf8')
      fs.rmSync(notesTmpFile)
    }

    // Debug output
    // console.error('AlexC: outputMap:', outputMap)
    // console.error('AlexC: stdout:', stdout)

    // outputMap now contains all set-output key-value pairs
    return {
      changelogFile: outputMap['changelog_file'] ?? '',
      channel: outputMap['channel']!,
      config: outputMap['config']!,
      gitTags: outputMap['git_tags']!.split(' '),
      notes,
      notesTmpFile: outputMap['notes_tmp_file'],
      prerelease: outputMap['prerelease'] === 'true',
      tags: outputMap['tags']!.split(' '),
      version: outputMap['version']!,
    } as Release
  }

  public async runFix(branch: string, opts: TestOptions = {}): Promise<Release> {
    await this.checkout(branch)
    await this.commit('fix: test')
    return this.runReleaseGen(opts)
  }

  public async runFeat(branch: string, opts: TestOptions = {}): Promise<Release> {
    await this.checkout(branch)
    await this.commit('feat: test')
    return this.runReleaseGen(opts)
  }

  public async runBreaking(branch: string, opts: TestOptions = {}): Promise<Release> {
    await this.checkout(branch)
    await this.commit('fix: test\nBREAKING CHANGE: test')
    return this.runReleaseGen(opts)
  }

  /** Replace commit hashes, the date and the repository URL with placeholders: the notes text can be compared as is */
  public static normalizeNotes(notes: string): string {
    const repo = notes.match(/\(?(https?:\/\S+?)\/(compare|commit|issues)\//)?.[1]
    return (repo ? notes.replaceAll(repo, '{repo}') : notes)
      .replace(/\b[0-9a-f]{40}\b/g, '{hash}')
      .replace(/\[[0-9a-f]{7}\]/g, '[{hash}]')
      .replace(/\(\d{4}-\d{2}-\d{2}\)/g, '({date})')
  }

  public static async expectError(callable: () => Promise<void>): Promise<string> {
    let error: any // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      await callable()
    } catch (e) {
      if (e instanceof NodeError) {
        error = e.cause
      } else {
        throw e
      }
    }
    expect(error).toBeDefined()
    const out = error.stdout.toString()
    const iError = out.indexOf('::error::')
    expect(iError, 'Expected output to contain "::error::"').toBeGreaterThanOrEqual(0)
    const nextLine = out.indexOf('\n', iError)
    return out.substring(iError + 9, nextLine > 0 ? nextLine : undefined).trim()
  }
}
