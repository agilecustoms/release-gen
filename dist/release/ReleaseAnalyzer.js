import micromatch from 'micromatch';
import { RELEASE_TYPES } from '../model.js';
const DEFAULT_RULES = [
    { breaking: true, release: 'major' },
    { revert: true, release: 'patch' },
    { type: 'feat', release: 'minor' },
    { type: 'fix', release: 'patch' },
    { type: 'perf', release: 'patch' },
    { type: 'FEAT', release: 'minor' },
    { type: 'FIX', release: 'patch' },
];
export function analyzeCommit(commit, customRules) {
    const custom = customRules ? matchRules(commit, customRules) : undefined;
    const type = custom === undefined ? matchRules(commit, DEFAULT_RULES) : custom;
    return type || null;
}
export function higherReleaseType(a, b) {
    if (!a || !b) {
        return a || b;
    }
    return RELEASE_TYPES.indexOf(a) < RELEASE_TYPES.indexOf(b) ? a : b;
}
export function filterReverted(commits) {
    const result = [];
    let held = [];
    let heldReverts = 0;
    for (const commit of commits) {
        const revert = held.find(h => h.revert && isReverted(commit, h));
        if (revert) {
            held.splice(held.indexOf(revert), 1);
            heldReverts--;
        }
        else if (commit.revert) {
            held.push(commit);
            heldReverts++;
        }
        else if (heldReverts > 0) {
            held.push(commit);
        }
        else {
            result.push(...held, commit);
            held = [];
        }
    }
    result.push(...held);
    return result;
}
function isReverted(commit, revert) {
    return commit.header.trim() === revert.revert.header?.trim() && commit.hash.trim() === revert.revert.hash?.trim();
}
function matchRules(commit, rules) {
    let result = undefined;
    for (const rule of rules) {
        if (!matches(commit, rule)) {
            continue;
        }
        if (!result || rank(rule.release) < rank(result)) {
            result = rule.release;
        }
        if (result === 'major') {
            break;
        }
    }
    return result;
}
function matches(commit, { breaking, revert, release: _, ...fields }) {
    if (breaking && commit.notes.length === 0) {
        return false;
    }
    if (revert && !commit.revert) {
        return false;
    }
    return Object.entries(fields).every(([field, expected]) => {
        const actual = commit[field];
        if (typeof expected === 'string' && typeof actual === 'string') {
            return micromatch.isMatch(actual, expected);
        }
        return actual === expected;
    });
}
function rank(release) {
    return release ? RELEASE_TYPES.indexOf(release) : -1;
}
