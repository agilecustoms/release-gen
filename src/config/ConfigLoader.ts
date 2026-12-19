import { type LegacyOverrides, loadLegacyConfig } from '../release/ReleaseConfig.js'
import { type Config, type ConfigLayer, DEFAULT_CONFIG } from './Config.js'
import { CONFIG_FILE, mergeConfig, parseConfig, readConfigFile, toYaml } from './ConfigFile.js'

const CONFIG_INPUT = 'config input'

/** Configuration inputs of the action: the `config` YAML, the inputs that are keys too, the old format */
export type ConfigInputs = {
  config?: string
  tagFormat?: string
  floatingTags?: boolean
  changelogFile?: string | false
  changelogTitle?: string
  legacy: LegacyOverrides
}

/** Config of the released repository with the repository URL, which is not a configuration key */
export type RepositoryConfig = Config & { repositoryUrl: string }

/**
 * Effective configuration, the layers from lowest to highest: built-in defaults, the old format
 * (.releaserc.json, release_branches and release_plugins inputs), the `config` input, `.release.yml`,
 * the inputs with the same meaning as a key
 */
export async function loadConfig(cwd: string, inputs: ConfigInputs, originUrl: string): Promise<RepositoryConfig> {
  const legacy = await loadLegacyConfig(cwd, inputs.legacy, originUrl)
  if (legacy.sources.length > 0) {
    console.warn(`Deprecated: ${legacy.sources.join(', ')} (semantic-release format) will not be read by the next major`
      + ` version of release-gen. The same configuration as ${CONFIG_FILE} (merged over the built-in defaults):\n`
      + toYaml(legacy.layer))
  }
  const layers: [ConfigLayer, string][] = [[legacy.layer, legacy.sources.join(', ')]]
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
  return { ...config, repositoryUrl: legacy.repositoryUrl }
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
