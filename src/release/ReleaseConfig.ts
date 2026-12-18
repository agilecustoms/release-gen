import fs from 'node:fs/promises'
import path from 'node:path'
import micromatch from 'micromatch'
import { type CommitTypeLayer, type CommitTypeSpec, type Config, type ConfigLayer, DEFAULT_TYPES, type Rule } from '../config/Config.js'
import { type BranchSpec, type PluginSpec, ReleaseError, type ReleaseType } from '../model.js'

const CONFIG_FILE = '.releaserc.json'

/** Section of release notes for a commit type, conventionalcommits preset `types` */
export type CommitType = {
  type: string
  section?: string
  hidden?: boolean
}

/** Rule mapping a commit to a release type, @semantic-release/commit-analyzer `releaseRules` */
export type ReleaseRule = {
  release: ReleaseType | false | null
  [field: string]: unknown
}

/** Default `types` of the conventionalcommits preset: the notes semantic-release renders w/o configuration */
export const SEMANTIC_RELEASE_TYPES: CommitType[] = [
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

/** Default rules of @semantic-release/commit-analyzer by type (breaking changes are `breaking` of the config) */
const SEMANTIC_RELEASE_RULES: Record<string, ReleaseType> = { feat: 'minor', fix: 'patch', perf: 'patch', revert: 'patch' }

/** The old inputs release_branches and release_plugins, parsed */
export type LegacyOverrides = {
  branches?: BranchSpec[]
  plugins?: PluginSpec[]
}

/**
 * The old format as a configuration layer, with the repository URL it names (or package.json, or the origin).
 * `sources` names what was found (the file, the inputs): empty if the repository has no old configuration
 */
export type LegacyConfig = {
  layer: ConfigLayer
  repositoryUrl: string
  sources: string[]
}

type PluginOptions = Record<string, unknown>

const ANALYZER = '@semantic-release/commit-analyzer'
const NOTES_GENERATOR = '@semantic-release/release-notes-generator'
// part of the default plugins of semantic-release, so a config may list them: dropped silently
const IGNORED_PLUGINS = ['@semantic-release/npm', '@semantic-release/github']

/**
 * Config in the semantic-release format: `.releaserc.json` (if any) under the old inputs, as a layer.
 * Plugin options replace the types whole, as they did in semantic-release: a built-in type they lack is removed
 */
export async function loadLegacyConfig(
  cwd: string, overrides: LegacyOverrides, originUrl: string
): Promise<LegacyConfig> {
  const file = await readJson(path.join(cwd, CONFIG_FILE))
  const sources = [
    file && CONFIG_FILE,
    overrides.branches && 'release_branches input',
    overrides.plugins && 'release_plugins input'
  ].filter((source): source is string => !!source)
  const layer: ConfigLayer = {}
  const branches = overrides.branches ?? toArray(file?.['branches'] as BranchSpec[] | BranchSpec | undefined)
  if (branches) {
    layer.branches = branches
  }
  const tagFormat = file?.['tagFormat'] as string | undefined
  if (tagFormat) {
    layer.tagFormat = tagFormat
  }
  const plugins = overrides.plugins ?? (file?.['plugins'] as PluginSpec[] | undefined) ?? []
  const { analyzer, notesGenerator } = parsePlugins(plugins)
  const repositoryUrl = (file?.['repositoryUrl'] as string | undefined) || await readPackageRepositoryUrl(cwd) || originUrl
  if (!repositoryUrl) {
    throw new ReleaseError('Repository URL not found: no "repositoryUrl" in .releaserc.json, "repository" in package.json or git remote "origin"')
  }

  const releaseRules = analyzer['releaseRules'] as ReleaseRule[] | undefined
  const commitTypes = (notesGenerator['presetConfig'] as { types?: CommitType[] } | undefined)?.types
  if (releaseRules || commitTypes) { // plugins w/o options leave the built-in types
    const { types, rules } = convertTypes(releaseRules ?? [], commitTypes ?? SEMANTIC_RELEASE_TYPES)
    // a hidden type stays hidden over a built-in section, a built-in type the old config lacks is removed
    const layerTypes: Record<string, CommitTypeLayer | false> = {}
    for (const [type, spec] of Object.entries(types)) {
      layerTypes[type] = { ...spec, section: spec.section ?? false }
    }
    for (const type of Object.keys(DEFAULT_TYPES)) {
      layerTypes[type] ??= false
    }
    layer.types = layerTypes
    layer.rules = rules
  }
  return { layer, repositoryUrl, sources }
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

/**
 * `types` and `rules` with the effect semantic-release gave to `releaseRules` and preset `types`:
 * a type is released as its rule says, else as the default rules do; it is shown unless hidden.
 * Rules by scope become `rules`, a rule by any other field is not supported
 */
export function convertTypes(releaseRules: ReleaseRule[], commitTypes: CommitType[]): Pick<Config, 'types' | 'rules'> {
  const types: Record<string, CommitTypeSpec> = {}
  for (const { type, section, hidden } of commitTypes) {
    types[type] = { release: SEMANTIC_RELEASE_RULES[type] ?? false }
    if (section !== undefined && !hidden) {
      types[type].section = section
    }
  }
  for (const [type, release] of Object.entries(SEMANTIC_RELEASE_RULES)) {
    types[type] ??= { release }
  }
  const rules: Rule[] = []
  for (const releaseRule of releaseRules) {
    const { release, type, scope, ...other } = releaseRule
    const unsupported = Object.keys(other).length > 0
      || (type !== undefined && typeof type !== 'string')
      || (scope !== undefined && (typeof scope !== 'string' || micromatch.scan(scope).isGlob))
      || (type === undefined && scope === undefined)
    if (unsupported) {
      throw new ReleaseError(`Release rule ${JSON.stringify(releaseRule)} is not supported: only "type" and an exact "scope", see "rules" in .release.yml`)
    }
    if (scope !== undefined) {
      const rule: Rule = { scope: scope as string, release: release || false }
      if (type !== undefined) {
        rule.type = type as string
      }
      rules.push(rule)
    } else {
      types[type as string] = { ...types[type as string], release: release || false }
    }
  }
  return { types, rules }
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
