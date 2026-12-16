import semver from 'semver';
const VERSION_PLACEHOLDER = '${version}';
export function makeTag(tagFormat, version) {
    return tagFormat.replace(VERSION_PLACEHOLDER, version);
}
export function hasOneVersionPlaceholder(tagFormat) {
    return tagFormat.split(VERSION_PLACEHOLDER).length === 2;
}
export function parseTags(tags, tagFormat, channelsByTag) {
    const [prefix, suffix] = tagFormat.split(VERSION_PLACEHOLDER);
    const pattern = new RegExp(`^${escapeRegExp(prefix)}(.+)${escapeRegExp(suffix)}$`);
    const result = [];
    for (const gitTag of tags) {
        const version = semver.clean(pattern.exec(gitTag)?.[1] ?? '');
        if (version) {
            result.push({ gitTag, version, channels: channelsByTag.get(gitTag) ?? [null] });
        }
    }
    return result;
}
export function parseTagNotes(lines) {
    const result = new Map();
    for (const line of lines) {
        const [refs = '', note] = line.trim().split('\t');
        const tags = [...refs.matchAll(/tag: ([^,)]+)/g)].map(match => match[1]);
        const channels = parseChannels(note);
        if (channels) {
            tags.forEach(tag => result.set(tag, channels));
        }
    }
    return result;
}
function parseChannels(note) {
    if (!note) {
        return undefined;
    }
    try {
        return JSON.parse(note).channels;
    }
    catch {
        return undefined;
    }
}
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
