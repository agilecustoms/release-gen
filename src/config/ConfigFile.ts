import fs from 'node:fs/promises'
import path from 'node:path'
import { Document, parse, type YAMLMap } from 'yaml'
import { type BranchObject, type BranchSpec, RELEASE_TYPES, ReleaseError, type ReleaseType } from '../model.js'
import { type Changelog, type CommitTypeLayer, type CommitTypeSpec, type Config, type ConfigLayer, DEFAULT_CHANGELOG, type Rule } from './Config.js'

export const CONFIG_FILE = '.release.yml'

const KEYS = ['branches', 'types', 'rules', 'breaking', 'tag-format', 'floating-tags', 'changelog', 'dev-branch-prefix',
  'release-gh', 'update-version-in-manifest']
const BRANCH_KEYS = ['name', 'channel', 'prerelease', 'range']
const TYPE_KEYS = ['release', 'section']
const RULE_KEYS = ['type', 'scope', 'release']
const CHANGELOG_KEYS = ['file', 'title']

/** Layer from `.release.yml` in `cwd`, undefined if there is no such file */
export async function readConfigFile(cwd: string): Promise<ConfigLayer | undefined> {
  let text: string
  try {
    text = await fs.readFile(path.join(cwd, CONFIG_FILE), 'utf8')
  } catch {
    return undefined
  }
  return parseConfig(text, CONFIG_FILE)
}

/** Layer from the YAML text of `.release.yml` or of the `config` input, `source` names it in errors */
export function parseConfig(text: string, source: string): ConfigLayer {
  let doc: unknown
  try {
    doc = parse(text)
  } catch (cause) {
    throw new ReleaseError(`${source}: invalid YAML: ${(cause as Error).message}`, cause)
  }
  if (doc === null || doc === undefined) {
    return {}
  }
  const layer: ConfigLayer = {}
  for (const [key, value] of Object.entries(asObject(doc, source, KEYS))) {
    const where = `${source}: ${key}`
    switch (key) {
      case 'branches':
        layer.branches = asArray(value, where).map((item, i) => parseBranch(item, `${where}[${i}]`))
        break
      case 'types':
        layer.types = Object.fromEntries(Object.entries(asObject(value, where))
          .map(([type, spec]) => [type, parseType(spec, `${where}.${type}`)]))
        break
      case 'rules':
        layer.rules = asArray(value, where).map((item, i) => parseRule(item, `${where}[${i}]`))
        break
      case 'breaking':
        layer.breaking = asReleaseType(value, where)
        break
      case 'tag-format':
        layer.tagFormat = asString(value, where)
        if (!layer.tagFormat.includes('${version}')) {
          throw new ReleaseError(`${where}: expected a format with \${version}, got ${describe(value)}`)
        }
        break
      case 'floating-tags':
        layer.floatingTags = asBoolean(value, where)
        break
      case 'changelog':
        layer.changelog = parseChangelog(value, where)
        break
      case 'dev-branch-prefix':
        layer.devBranchPrefix = asString(value, where, true)
        break
      case 'release-gh':
        layer.releaseGh = asBoolean(value, where)
        break
      case 'update-version-in-manifest':
        layer.updateVersionInManifest = asBoolean(value, where)
        break
      default:
        throw new ReleaseError(`${source}: unknown key "${key}", the keys are: ${KEYS.join(', ')}`)
    }
  }
  return layer
}

/**
 * The layer over the base: a key is taken from the layer if it sets it, `types` merged per type and per field.
 * `source` names the layer in errors
 */
export function mergeConfig(base: Config, layer: ConfigLayer, source: string): Config {
  const types = { ...base.types }
  for (const [type, spec] of Object.entries(layer.types ?? {})) {
    if (spec === false) {
      delete types[type]
      continue
    }
    const merged: CommitTypeSpec = { ...types[type] } as CommitTypeSpec
    if (spec.release !== undefined) {
      merged.release = spec.release
    }
    if (spec.section === false) {
      delete merged.section
    } else if (spec.section !== undefined) {
      merged.section = spec.section
    }
    if (merged.release === undefined) {
      throw new ReleaseError(`${source}: types.${type}.release: required for a type the layers below don't have`)
    }
    types[type] = merged
  }
  let changelog = base.changelog
  if (layer.changelog === false) {
    changelog = false
  } else if (layer.changelog !== undefined) {
    changelog = { ...(base.changelog || DEFAULT_CHANGELOG), ...layer.changelog }
  }
  return {
    branches: layer.branches ?? base.branches,
    types,
    rules: layer.rules ?? base.rules,
    breaking: layer.breaking ?? base.breaking,
    tagFormat: layer.tagFormat ?? base.tagFormat,
    floatingTags: layer.floatingTags ?? base.floatingTags,
    changelog,
    devBranchPrefix: layer.devBranchPrefix ?? base.devBranchPrefix,
    releaseGh: layer.releaseGh ?? base.releaseGh,
    updateVersionInManifest: layer.updateVersionInManifest ?? base.updateVersionInManifest
  }
}

/** A configuration (or a layer of it) as `.release.yml` text: the keys it sets, in the order of the schema */
export function toYaml(config: ConfigLayer): string {
  const keys = toKeys(config).filter(([key, value]) => key !== 'rules' || (value as Rule[]).length > 0)
  const doc = new Document(Object.fromEntries(keys))
  // a type on one line, as in the documentation: feat: { release: minor, section: Features }
  const types = doc.get('types') as YAMLMap | undefined
  for (const pair of types?.items ?? []) {
    if (pair.value instanceof Object && 'items' in pair.value) {
      (pair.value as YAMLMap).flow = true
    }
  }
  return doc.toString({ lineWidth: 0 })
}

/** The effective configuration as JSON with the keys of `.release.yml`: the output for agilecustoms/release */
export function toJson(config: Config): string {
  return JSON.stringify(Object.fromEntries(toKeys(config)))
}

/** The keys a configuration (or a layer of it) sets, with the names of `.release.yml`, in the order of the schema */
function toKeys(config: ConfigLayer): [string, unknown][] {
  const keys: [string, unknown][] = [
    ['branches', config.branches],
    ['types', config.types],
    ['rules', config.rules],
    ['breaking', config.breaking],
    ['tag-format', config.tagFormat],
    ['floating-tags', config.floatingTags],
    ['changelog', config.changelog],
    ['dev-branch-prefix', config.devBranchPrefix],
    ['release-gh', config.releaseGh],
    ['update-version-in-manifest', config.updateVersionInManifest]
  ]
  return keys.filter(([, value]) => value !== undefined)
}

function parseBranch(value: unknown, where: string): BranchSpec {
  if (typeof value === 'string') {
    return asString(value, where)
  }
  const object = asObject(value, where, BRANCH_KEYS)
  const branch: BranchObject = { name: asString(object['name'], `${where}.name`) }
  if ('channel' in object) {
    branch.channel = object['channel'] === false ? false : asString(object['channel'], `${where}.channel`)
  }
  if ('prerelease' in object) {
    const prerelease = object['prerelease']
    branch.prerelease = typeof prerelease === 'boolean' ? prerelease : asString(prerelease, `${where}.prerelease`)
  }
  if ('range' in object) {
    branch.range = asString(object['range'], `${where}.range`)
  }
  return branch
}

function parseType(value: unknown, where: string): CommitTypeLayer | false {
  if (value === false) {
    return false
  }
  const object = asObject(value, where, TYPE_KEYS)
  const spec: CommitTypeLayer = {}
  if ('release' in object) {
    spec.release = asRelease(object['release'], `${where}.release`)
  }
  if ('section' in object) {
    spec.section = object['section'] === false ? false : asString(object['section'], `${where}.section`)
  }
  return spec
}

function parseRule(value: unknown, where: string): Rule {
  const object = asObject(value, where, RULE_KEYS)
  const rule: Rule = {
    scope: asString(object['scope'], `${where}.scope`),
    release: asRelease(object['release'], `${where}.release`)
  }
  if ('type' in object) {
    rule.type = asString(object['type'], `${where}.type`)
  }
  return rule
}

function parseChangelog(value: unknown, where: string): Partial<Changelog> | false {
  if (value === false) {
    return false
  }
  const object = asObject(value, where, CHANGELOG_KEYS)
  const changelog: Partial<Changelog> = {}
  if ('file' in object) {
    changelog.file = asString(object['file'], `${where}.file`)
  }
  if ('title' in object) {
    changelog.title = asString(object['title'], `${where}.title`, true)
  }
  return changelog
}

function asObject(value: unknown, where: string, keys?: string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ReleaseError(`${where}: expected a mapping, got ${describe(value)}`)
  }
  const object = value as Record<string, unknown>
  const unknown = keys ? Object.keys(object).filter(key => !keys.includes(key)) : []
  if (unknown.length > 0) {
    throw new ReleaseError(`${where}: unknown key "${unknown[0]}", the keys are: ${keys!.join(', ')}`)
  }
  return object
}

function asArray(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new ReleaseError(`${where}: expected a list, got ${describe(value)}`)
  }
  return value
}

function asString(value: unknown, where: string, emptyOk = false): string {
  if (typeof value !== 'string' || (!emptyOk && value.trim() === '')) {
    throw new ReleaseError(`${where}: expected a non-empty string, got ${describe(value)}`)
  }
  return value
}

function asBoolean(value: unknown, where: string): boolean {
  if (typeof value !== 'boolean') {
    throw new ReleaseError(`${where}: expected true or false, got ${describe(value)}`)
  }
  return value
}

function asRelease(value: unknown, where: string): ReleaseType | false {
  if (value === false) {
    return false
  }
  return asReleaseType(value, where, `${RELEASE_TYPES.join(', ')} or false`)
}

function asReleaseType(value: unknown, where: string, expected = RELEASE_TYPES.join(', ')): ReleaseType {
  if (typeof value !== 'string' || !RELEASE_TYPES.includes(value as ReleaseType)) {
    throw new ReleaseError(`${where}: expected ${expected}, got ${describe(value)}`)
  }
  return value as ReleaseType
}

function describe(value: unknown): string {
  return value === undefined ? 'nothing' : JSON.stringify(value)
}
