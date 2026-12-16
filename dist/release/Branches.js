import micromatch from 'micromatch';
import semver from 'semver';
import { ReleaseError } from '../model.js';
const FIRST_RELEASE = '1.0.0';
const MAINTENANCE_RANGE = /^\d+(?:\.(?:\d+|x))?\.x$/i;
const MAJOR_RANGE = /^\d+\.x(?:\.x)?$/i;
export function findBranchSpec(specs, branch) {
    for (const spec of specs) {
        const name = typeof spec === 'string' ? spec : spec.name;
        if (micromatch.isMatch(branch, name)) {
            return typeof spec === 'string' ? { name: branch } : { ...spec, name: branch };
        }
    }
    throw new ReleaseError(`Branch "${branch}" not found in branches: ${JSON.stringify(specs)}`);
}
export function expandBranches(specs, remoteBranches) {
    const unmatched = [...remoteBranches];
    const result = [];
    for (const spec of specs) {
        const object = typeof spec === 'string' ? { name: spec } : spec;
        const matched = micromatch(unmatched, object.name);
        for (const name of matched) {
            unmatched.splice(unmatched.indexOf(name), 1);
            const expanded = { ...object, name };
            for (const [key, value] of Object.entries(object)) {
                if (key !== 'name' && typeof value === 'string') {
                    expanded[key] = value.replaceAll('${name}', name);
                }
            }
            result.push(expanded);
        }
    }
    return result;
}
export function normalizeBranches(branches) {
    const maintenance = branches.filter(isMaintenance);
    const prerelease = branches.filter(isPrerelease);
    const release = branches.filter(branch => !isMaintenance(branch) && !isPrerelease(branch));
    checkBranches(maintenance, prerelease, release);
    return [
        ...normalizeMaintenance(maintenance, release),
        ...normalizeRelease(release),
        ...normalizePrerelease(prerelease)
    ];
}
function isMaintenance({ name, range }) {
    return (range !== undefined && range !== false) || MAINTENANCE_RANGE.test(name);
}
function isPrerelease({ prerelease }) {
    return prerelease !== undefined && prerelease !== false;
}
function checkBranches(maintenance, prerelease, release) {
    for (const branch of maintenance) {
        if (branch.range && !MAINTENANCE_RANGE.test(branch.range)) {
            throw new ReleaseError(`Maintenance branch "${branch.name}" has invalid range "${branch.range}", expected N.x.x or N.N.x`);
        }
    }
    for (const branch of prerelease) {
        const preid = branch.prerelease === true ? branch.name : branch.prerelease;
        if (!semver.valid(`1.0.0-${preid}.1`)) {
            throw new ReleaseError(`Prerelease branch "${branch.name}" has invalid prerelease id "${preid}"`);
        }
    }
    if (release.length === 0 || release.length > 3) {
        const names = release.map(branch => branch.name);
        throw new ReleaseError(`There must be 1 to 3 release branches (not maintenance, not prerelease), found ${release.length}: ${JSON.stringify(names)}`);
    }
}
function normalizeMaintenance(maintenance, release) {
    const withRange = maintenance.map(branch => ({ ...branch, range: branch.range || branch.name }));
    const sorted = withRange.toSorted((a, b) => a.range < b.range ? -1 : a.range > b.range ? 1 : 0);
    return sorted.map((branch, index) => {
        const previous = sorted[index - 1];
        const maintenanceMin = MAJOR_RANGE.test(branch.range) && previous && !MAJOR_RANGE.test(previous.range)
            ? upperBound(previous.range)
            : lowerBound(branch.range);
        const min = highest(latestVersion(branch.tags) || FIRST_RELEASE, maintenanceMin);
        const mainTags = release[0]?.tags ?? [];
        const base = firstVersion(mainTags, sorted) || latestVersion(mainTags) || FIRST_RELEASE;
        const max = lowest(base, upperBound(branch.range));
        return {
            name: branch.name,
            type: 'maintenance',
            channel: branch.channel === undefined ? branch.name : branch.channel || undefined,
            tags: branch.tags,
            range: `>=${min} <${max}`
        };
    });
}
function normalizeRelease(release) {
    let lastVersion = latestVersion(release[0].tags) || FIRST_RELEASE;
    return release.map((branch, index) => {
        lastVersion = highest(latestVersion(branch.tags), lastVersion);
        const next = release[index + 1];
        const bound = next ? firstVersion(next.tags, release.slice(0, index + 1)) : undefined;
        const channel = index === 0 ? branch.channel : branch.channel === undefined ? branch.name : branch.channel;
        return {
            name: branch.name,
            type: 'release',
            channel: channel || undefined,
            tags: branch.tags,
            range: `>=${lastVersion}${bound ? ` <${bound}` : ''}`
        };
    });
}
function normalizePrerelease(prerelease) {
    return prerelease.map(branch => ({
        name: branch.name,
        type: 'prerelease',
        channel: branch.channel === undefined ? branch.name : branch.channel || undefined,
        tags: branch.tags,
        prerelease: branch.prerelease === true ? branch.name : branch.prerelease
    }));
}
export function latestVersion(tags, withPrerelease = false) {
    return tags.map(tag => tag.version)
        .filter(version => withPrerelease || !semver.prerelease(version))
        .sort(semver.rcompare)[0];
}
function firstVersion(tags, lowerBranches) {
    const versions = tags.map(tag => tag.version);
    const lowerVersions = lowerBranches.flatMap(branch => branch.tags.map(tag => tag.version)).sort(semver.rcompare);
    const highestLower = lowerVersions[0];
    if (highestLower) {
        return versions.sort(semver.compare).find(version => semver.gt(version, highestLower));
    }
    return versions.filter(version => !semver.prerelease(version)).sort(semver.compare)[0];
}
function lowerBound(range) {
    return semver.minVersion(range).version;
}
function upperBound(range) {
    const match = /<(\d+\.\d+\.\d+)(?:-\d+)?$/.exec(semver.validRange(range) ?? '');
    return match[1];
}
function highest(a, b) {
    return a && b ? (semver.gt(a, b) ? a : b) : a || b;
}
function lowest(a, b) {
    return a && b ? (semver.lt(a, b) ? a : b) : a || b;
}
