import semver from 'semver'

/** Release tag of a branch with the channels it was released to (git notes written by the release action) */
export type Tag = {
  gitTag: string
  version: string
  channels: (string | null)[]
}

const VERSION_PLACEHOLDER = '${version}'

export function makeTag(tagFormat: string, version: string): string {
  return tagFormat.replace(VERSION_PLACEHOLDER, version)
}

export function hasOneVersionPlaceholder(tagFormat: string): boolean {
  return tagFormat.split(VERSION_PLACEHOLDER).length === 2
}

/** A tag that is a version in the tag format, ex: `v1.2.3` for `v${version}` */
export function isVersionTag(tag: string, tagFormat: string): boolean {
  return parseTags([tag], tagFormat, new Map()).length > 0
}

/** Tags of a branch that are versions in the tag format, with their channels */
export function parseTags(tags: string[], tagFormat: string, channelsByTag: Map<string, (string | null)[]>): Tag[] {
  const [prefix, suffix] = tagFormat.split(VERSION_PLACEHOLDER) as [string, string]
  const pattern = new RegExp(`^${escapeRegExp(prefix)}(.+)${escapeRegExp(suffix)}$`)
  const result: Tag[] = []
  for (const gitTag of tags) {
    const version = semver.clean(pattern.exec(gitTag)?.[1] ?? '')
    if (version) {
      result.push({ gitTag, version, channels: channelsByTag.get(gitTag) ?? [null] })
    }
  }
  return result
}

/**
 * Channels of tags from `git log --tags --no-walk --format=%d%x09%N --notes=refs/notes/semantic-release*` lines:
 * ` (tag: v1.2.3, tag: latest)<TAB>{"channels":["next"]}`
 */
export function parseTagNotes(lines: string[]): Map<string, (string | null)[]> {
  const result = new Map<string, (string | null)[]>()
  for (const line of lines) {
    const [refs = '', note] = line.trim().split('\t')
    const tags = [...refs.matchAll(/tag: ([^,)]+)/g)].map(match => match[1]!)
    const channels = parseChannels(note)
    if (channels) {
      tags.forEach(tag => result.set(tag, channels))
    }
  }
  return result
}

function parseChannels(note: string | undefined): (string | null)[] | undefined {
  if (!note) {
    return undefined
  }
  try {
    return JSON.parse(note).channels
  } catch {
    return undefined
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
