import { execFile as execFileCallback } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import util from 'node:util';
const execFile = util.promisify(execFileCallback);
export class GitClient {
    cwd;
    constructor(cwd) {
        this.cwd = cwd;
    }
    async commit(type) {
        await fs.writeFile(path.join(this.cwd, 'release-gen'), '');
        await this.git('add', 'release-gen');
        await this.git('commit', '-m', `${type}: synthetic`);
    }
    async revert() {
        await this.git('reset', '--hard', 'HEAD~1');
    }
    async getCurrentBranch() {
        return this.git('rev-parse', '--abbrev-ref', 'HEAD');
    }
    async getOriginUrl() {
        return this.git('config', '--get', 'remote.origin.url').catch(() => '');
    }
    async isValidTagName(tag) {
        return this.git('check-ref-format', `refs/tags/${tag}`).then(() => true, () => false);
    }
    async getRemoteBranches(repositoryUrl) {
        const out = await this.git('ls-remote', '--heads', '--', repositoryUrl);
        return out.split('\n')
            .map(line => line.match(/refs\/heads\/(.+)$/)?.[1])
            .filter(name => name !== undefined);
    }
    async fetchBranch(repositoryUrl, branch, currentBranch) {
        const args = branch === currentBranch
            ? ['--tags', '--', repositoryUrl]
            : ['--tags', '--update-head-ok', '--', repositoryUrl, `+refs/heads/${branch}:refs/heads/${branch}`];
        await this.fetch(args);
    }
    async fetchNotes(repositoryUrl) {
        await this.fetch(['--', repositoryUrl, '+refs/notes/*:refs/notes/*']).catch(() => undefined);
    }
    async getTags(branch) {
        const out = await this.git('tag', '--merged', branch);
        return out.split('\n').map(tag => tag.trim()).filter(Boolean);
    }
    async getTagNoteLines() {
        const out = await this.git('log', '--tags=*', '--decorate-refs=refs/tags/*', '--no-walk', '--format=%d%x09%N', '--notes=refs/notes/semantic-release*');
        return out.split('\n').filter(line => line.trim() !== '');
    }
    async getCommits(from) {
        const range = from ? `${from}..HEAD` : 'HEAD';
        const out = await this.git('log', '--format=%H%x1f%cI%x1f%B%x1e', range);
        return out.split('\x1e')
            .map(record => record.split('\x1f'))
            .filter(fields => fields.length === 3)
            .map(([hash, committerDate, message]) => ({
            hash: hash.trim(),
            committerDate: committerDate,
            message: message.trim()
        }));
    }
    async fetch(args) {
        try {
            await this.git('fetch', '--unshallow', ...args);
        }
        catch {
            await this.git('fetch', ...args);
        }
    }
    async git(...args) {
        const { stdout } = await execFile('git', args, { cwd: this.cwd, maxBuffer: 16 * 1024 * 1024 });
        return stdout.trim();
    }
}
