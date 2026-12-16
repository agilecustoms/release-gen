import fs from 'node:fs/promises';
import path from 'node:path';
import { ReleaseError } from '../model.js';
const CONFIG_FILE = '.releaserc.json';
export const DEFAULT_BRANCHES = [
    '+([0-9])?(.{+([0-9]),x}).x',
    'master',
    'main',
    'next',
    'next-major',
    { name: 'beta', prerelease: true },
    { name: 'alpha', prerelease: true },
];
export const DEFAULT_TAG_FORMAT = 'v${version}';
export const DEFAULT_COMMIT_TYPES = [
    { type: 'feat', section: 'Features' },
    { type: 'feature', section: 'Features' },
    { type: 'fix', section: 'Bug Fixes' },
    { type: 'perf', section: 'Performance Improvements' },
    { type: 'revert', section: 'Reverts' },
    { type: 'docs', section: 'Documentation', hidden: true },
    { type: 'style', section: 'Styles', hidden: true },
    { type: 'chore', section: 'Miscellaneous Chores', hidden: true },
    { type: 'refactor', section: 'Code Refactoring', hidden: true },
    { type: 'test', section: 'Tests', hidden: true },
    { type: 'build', section: 'Build System', hidden: true },
    { type: 'ci', section: 'Continuous Integration', hidden: true },
];
const ANALYZER = '@semantic-release/commit-analyzer';
const NOTES_GENERATOR = '@semantic-release/release-notes-generator';
const IGNORED_PLUGINS = ['@semantic-release/npm', '@semantic-release/github'];
export async function loadReleaseConfig(cwd, overrides, originUrl) {
    const file = await readJson(path.join(cwd, CONFIG_FILE)) ?? {};
    const branches = overrides.branches ?? toArray(file['branches']) ?? DEFAULT_BRANCHES;
    const tagFormat = overrides.tagFormat || file['tagFormat'] || DEFAULT_TAG_FORMAT;
    const plugins = overrides.plugins ?? file['plugins'] ?? [];
    const { analyzer, notesGenerator } = parsePlugins(plugins);
    const repositoryUrl = file['repositoryUrl'] || await readPackageRepositoryUrl(cwd) || originUrl;
    if (!repositoryUrl) {
        throw new ReleaseError('Repository URL not found: no "repositoryUrl" in .releaserc.json, "repository" in package.json or git remote "origin"');
    }
    const presetConfig = notesGenerator['presetConfig'];
    return {
        branches,
        tagFormat,
        repositoryUrl,
        releaseRules: analyzer['releaseRules'],
        commitTypes: presetConfig?.types ?? DEFAULT_COMMIT_TYPES,
        linkCompare: notesGenerator['linkCompare'],
        linkReferences: notesGenerator['linkReferences']
    };
}
export function parsePlugins(plugins) {
    const options = { [ANALYZER]: {}, [NOTES_GENERATOR]: {} };
    for (const plugin of plugins) {
        const [name, pluginOptions = {}] = typeof plugin === 'string' ? [plugin] : plugin;
        if (name !== ANALYZER && name !== NOTES_GENERATOR) {
            if (!IGNORED_PLUGINS.includes(name)) {
                console.warn(`Plugin "${name}" is not supported by in "release-gen" action, skipping it`);
            }
            continue;
        }
        const preset = pluginOptions['preset'];
        if (preset && preset !== 'conventionalcommits') {
            throw new ReleaseError(`Starting from v4 (Feb 1, 2026) only "conventionalcommits" preset supported. Encountered "${preset}"`);
        }
        options[name] = pluginOptions;
    }
    return { analyzer: options[ANALYZER], notesGenerator: options[NOTES_GENERATOR] };
}
async function readPackageRepositoryUrl(cwd) {
    const packageJson = await readJson(path.join(cwd, 'package.json'));
    const repository = packageJson?.['repository'];
    return typeof repository === 'string' ? repository : repository?.url;
}
async function readJson(file) {
    let content;
    try {
        content = await fs.readFile(file, 'utf8');
    }
    catch {
        return undefined;
    }
    try {
        return JSON.parse(content);
    }
    catch (cause) {
        throw new ReleaseError(`Failed to parse ${file}`, cause);
    }
}
function toArray(value) {
    if (value === undefined) {
        return undefined;
    }
    return Array.isArray(value) ? value : [value];
}
