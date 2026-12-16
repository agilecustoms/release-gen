import { execFile as execFileCallback } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import util from 'node:util'

const execFile = util.promisify(execFileCallback)

/** Commit as read from git log */
export type GitCommit = {
  hash: string
  message: string
  committerDate: string
}

/** Git operations on the released repository (cwd). Network calls take the repository URL explicitly */
export class GitClient {
  constructor(private readonly cwd: string) {}

  public async commit(type: string): Promise<void> {
    await fs.writeFile(path.join(this.cwd, 'release-gen'), '')
    await this.git('add', 'release-gen')
    await this.git('commit', '-m', `${type}: synthetic`)
  }

  public async revert(): Promise<void> {
    await this.git('reset', '--hard', 'HEAD~1')
  }

  public async getCurrentBranch(): Promise<string> {
    return this.git('rev-parse', '--abbrev-ref', 'HEAD')
  }

  public async getOriginUrl(): Promise<string> {
    return this.git('config', '--get', 'remote.origin.url').catch(() => '')
  }

  public async isValidTagName(tag: string): Promise<boolean> {
    return this.git('check-ref-format', `refs/tags/${tag}`).then(() => true, () => false)
  }

  public async getRemoteBranches(repositoryUrl: string): Promise<string[]> {
    const out = await this.git('ls-remote', '--heads', '--', repositoryUrl)
    return out.split('\n')
      .map(line => line.match(/refs\/heads\/(.+)$/)?.[1])
      .filter(name => name !== undefined)
  }

  /**
   * Fetch a release branch with its tags. The current branch is fetched as is,
   * any other branch is fetched into a local branch of the same name (git tag --merged needs it).
   * The clone can be shallow (GitHub checkout), so --unshallow is tried first
   */
  public async fetchBranch(repositoryUrl: string, branch: string, currentBranch: string): Promise<void> {
    const args = branch === currentBranch
      ? ['--tags', '--', repositoryUrl]
      : ['--tags', '--update-head-ok', '--', repositoryUrl, `+refs/heads/${branch}:refs/heads/${branch}`]
    await this.fetch(args)
  }

  /** Git notes hold the channels of the tags (semantic-release convention), checkout does not fetch them */
  public async fetchNotes(repositoryUrl: string): Promise<void> {
    await this.fetch(['--', repositoryUrl, '+refs/notes/*:refs/notes/*']).catch(() => undefined)
  }

  public async getTags(branch: string): Promise<string[]> {
    const out = await this.git('tag', '--merged', branch)
    return out.split('\n').map(tag => tag.trim()).filter(Boolean)
  }

  /** Notes of all tags as raw lines `(tag: v1.2.3, tag: latest)<TAB>{"channels":[...]}`, one per tagged commit */
  public async getTagNoteLines(): Promise<string[]> {
    const out = await this.git('log', '--tags=*', '--decorate-refs=refs/tags/*', '--no-walk',
      '--format=%d%x09%N', '--notes=refs/notes/semantic-release*')
    return out.split('\n').filter(line => line.trim() !== '')
  }

  /** Commits of the current branch since `from` (exclusive), newest first, all commits if `from` is not given */
  public async getCommits(from?: string): Promise<GitCommit[]> {
    const range = from ? `${from}..HEAD` : 'HEAD'
    const out = await this.git('log', '--format=%H%x1f%cI%x1f%B%x1e', range)
    return out.split('\x1e')
      .map(record => record.split('\x1f'))
      .filter(fields => fields.length === 3)
      .map(([hash, committerDate, message]) => ({
        hash: hash!.trim(),
        committerDate: committerDate!,
        message: message!.trim()
      }))
  }

  private async fetch(args: string[]): Promise<void> {
    try {
      await this.git('fetch', '--unshallow', ...args)
    } catch {
      await this.git('fetch', ...args)
    }
  }

  private async git(...args: string[]): Promise<string> {
    const { stdout } = await execFile('git', args, { cwd: this.cwd, maxBuffer: 16 * 1024 * 1024 })
    return stdout.trim()
  }
}
