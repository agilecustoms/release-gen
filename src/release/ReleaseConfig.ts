import fs from 'node:fs/promises'
import path from 'node:path'
import { type BranchSpec, type PluginSpec, ReleaseError, type ReleaseType } from '../model.js'

const CONFIG_FILE = '.releaserc.json'

export const DEFAULT_BRANCHES: BranchSpec[] = [
  '+([0-9])?(.{+([0-9]),x}).x',
  'master',
  'main',
  'next',
  'next-major',
  { name: 'beta', prerelease: true },
  { name: 'alpha', prerelease: true },
]
export const DEFAULT_TAG_FORMAT = 'v${version}'

/** Section of release notes for a commit type, conventionalcommits preset `types` */
export type CommitType = {
  type: string
  section?: string
  hidden?: boolean
}

/** Rule mapping a commit to a release type, @semantic-release/commit-analyzer `releaseRules` */
export type ReleaseRule = {
  release: ReleaseType | false | null
  breaking?: boolean
  revert?: boolean
  [field: string]: unknown
}

export const DEFAULT_COMMIT_TYPES: CommitType[] = [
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
]

export type ReleaseConfig = {
  branches: BranchSpec[]
  tagFormat: string
  repositoryUrl: string
  releaseRules?: ReleaseRule[]
  commitTypes: CommitType[]
  linkCompare?: boolean
  linkReferences?: boolean
}

/** Overrides of the config file, from the action inputs */
export type ConfigOverrides = {
  branches?: BranchSpec[]
  tagFormat?: string
  plugins?: PluginSpec[]
}

type PluginOptions = Record<string, unknown>

const ANALYZER = '@semantic-release/commit-analyzer'
const NOTES_GENERATOR = '@semantic-release/release-notes-generator'
// part of the default plugins of semantic-release, so a config may list them: dropped silently
const IGNORED_PLUGINS = ['@semantic-release/npm', '@semantic-release/github']

/** Config of the released repository: `.releaserc.json` (if any) under action inputs, with defaults */
export async function loadReleaseConfig(
  cwd: string, overrides: ConfigOverrides, originUrl: string
): Promise<ReleaseConfig> {
  const file = await readJson(path.join(cwd, CONFIG_FILE)) ?? {}
  const branches = overrides.branches ?? toArray(file['branches'] as BranchSpec[] | BranchSpec | undefined) ?? DEFAULT_BRANCHES
  const tagFormat = overrides.tagFormat || (file['tagFormat'] as string | undefined) || DEFAULT_TAG_FORMAT
  const plugins = overrides.plugins ?? (file['plugins'] as PluginSpec[] | undefined) ?? []
  const { analyzer, notesGenerator } = parsePlugins(plugins)
  const repositoryUrl = (file['repositoryUrl'] as string | undefined) || await readPackageRepositoryUrl(cwd) || originUrl
  if (!repositoryUrl) {
    throw new ReleaseError('Repository URL not found: no "repositoryUrl" in .releaserc.json, "repository" in package.json or git remote "origin"')
  }

  const presetConfig = notesGenerator['presetConfig'] as { types?: CommitType[] } | undefined
  return {
    branches,
    tagFormat,
    repositoryUrl,
    releaseRules: analyzer['releaseRules'] as ReleaseRule[] | undefined,
    commitTypes: presetConfig?.types ?? DEFAULT_COMMIT_TYPES,
    linkCompare: notesGenerator['linkCompare'] as boolean | undefined,
    linkReferences: notesGenerator['linkReferences'] as boolean | undefined
  }
}

/** Options of the two plugins release-gen implements; other plugins are skipped */
export function parsePlugins(plugins: PluginSpec[]): { analyzer: PluginOptions, notesGenerator: PluginOptions } {
  const options: Record<string, PluginOptions> = { [ANALYZER]: {}, [NOTES_GENERATOR]: {} }
  for (const plugin of plugins) {
    const [name, pluginOptions = {}] = typeof plugin === 'string' ? [plugin] : plugin
    if (name !== ANALYZER && name !== NOTES_GENERATOR) {
      if (!IGNORED_PLUGINS.includes(name)) {
        console.warn(`Plugin "${name}" is not supported by in "release-gen" action, skipping it`)
      }
      continue
    }
    const preset = pluginOptions['preset']
    if (preset && preset !== 'conventionalcommits') {
      throw new ReleaseError(`Starting from v4 (Feb 1, 2026) only "conventionalcommits" preset supported. Encountered "${preset}"`)
    }
    options[name] = pluginOptions
  }
  return { analyzer: options[ANALYZER]!, notesGenerator: options[NOTES_GENERATOR]! }
}

async function readPackageRepositoryUrl(cwd: string): Promise<string | undefined> {
  const packageJson = await readJson(path.join(cwd, 'package.json'))
  const repository = packageJson?.['repository'] as string | { url?: string } | undefined
  return typeof repository === 'string' ? repository : repository?.url
}

async function readJson(file: string): Promise<Record<string, unknown> | undefined> {
  let content: string
  try {
    content = await fs.readFile(file, 'utf8')
  } catch {
    return undefined
  }
  try {
    return JSON.parse(content)
  } catch (cause) {
    throw new ReleaseError(`Failed to parse ${file}`, cause)
  }
}

function toArray<T>(value: T[] | T | undefined): T[] | undefined {
  if (value === undefined) {
    return undefined
  }
  return Array.isArray(value) ? value : [value]
}
