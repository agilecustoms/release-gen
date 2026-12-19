import fs from 'node:fs/promises'
import path from 'node:path'
import { ReleaseError } from '../model.js'
import { type Config, type ConfigLayer, DEFAULT_CONFIG } from './Config.js'
import { CONFIG_FILE, mergeConfig, parseConfig, readConfigFile, toYaml } from './ConfigFile.js'

const CONFIG_INPUT = 'config input'
// the semantic-release configuration file, read by release-gen 6 (with a warning), not by 7
const OLD_CONFIG_FILE = '.releaserc.json'
const CONFIG_DOCS = 'https://github.com/agilecustoms/release/blob/main/docs/configuration.md'

/** Configuration inputs of the action: the `config` YAML and the inputs that are keys too */
export type ConfigInputs = {
  config?: string
  tagFormat?: string
  floatingTags?: boolean
  changelogFile?: string | false
  changelogTitle?: string
}

/** Config of the released repository with the repository URL, which is not a configuration key */
export type RepositoryConfig = Config & { repositoryUrl: string }

/**
 * Effective configuration, the layers from lowest to highest: built-in defaults, the `config` input, `.release.yml`,
 * the inputs with the same meaning as a key. The repository URL comes from package.json, else from the origin
 */
export async function loadConfig(cwd: string, inputs: ConfigInputs, originUrl: string): Promise<RepositoryConfig> {
  if (await exists(path.join(cwd, OLD_CONFIG_FILE))) {
    throw new ReleaseError(`${OLD_CONFIG_FILE} is not read since release-gen 7: move the configuration to`
      + ` ${CONFIG_FILE} (${CONFIG_DOCS}), release-gen 6 prints the equivalent ${CONFIG_FILE} in its deprecation warning`)
  }
  const layers: [ConfigLayer, string][] = []
  if (inputs.config) {
    layers.push([parseConfig(inputs.config, CONFIG_INPUT), CONFIG_INPUT])
  }
  const file = await readConfigFile(cwd)
  if (file) {
    layers.push([file, CONFIG_FILE])
  }
  layers.push([inputsLayer(inputs), 'inputs'])
  const config = layers.reduce((base, [layer, source]) => mergeConfig(base, layer, source), DEFAULT_CONFIG)
  console.log(`Release configuration (${CONFIG_FILE}, inputs and defaults merged):\n${toYaml(config)}`)
  const repositoryUrl = await readPackageRepositoryUrl(cwd) || originUrl
  if (!repositoryUrl) {
    throw new ReleaseError('Repository URL not found: no "repository" in package.json and no git remote "origin"')
  }
  return { ...config, repositoryUrl }
}

function inputsLayer(inputs: ConfigInputs): ConfigLayer {
  const layer: ConfigLayer = {}
  if (inputs.tagFormat) {
    layer.tagFormat = inputs.tagFormat
  }
  if (inputs.floatingTags !== undefined) {
    layer.floatingTags = inputs.floatingTags
  }
  if (inputs.changelogFile === false) {
    layer.changelog = false
  } else if (inputs.changelogFile || inputs.changelogTitle) {
    layer.changelog = {}
    if (inputs.changelogFile) {
      layer.changelog.file = inputs.changelogFile
    }
    if (inputs.changelogTitle) {
      layer.changelog.title = inputs.changelogTitle
    }
  }
  return layer
}

/** `repository` of package.json (a URL or `{ url }`), undefined w/o the file or the field */
async function readPackageRepositoryUrl(cwd: string): Promise<string | undefined> {
  let content: string
  try {
    content = await fs.readFile(path.join(cwd, 'package.json'), 'utf8')
  } catch {
    return undefined
  }
  let packageJson: Record<string, unknown>
  try {
    packageJson = JSON.parse(content)
  } catch (cause) {
    throw new ReleaseError('Failed to parse package.json', cause)
  }
  const repository = packageJson['repository'] as string | { url?: string } | undefined
  return typeof repository === 'string' ? repository : repository?.url
}

function exists(file: string): Promise<boolean> {
  return fs.access(file).then(() => true, () => false)
}
