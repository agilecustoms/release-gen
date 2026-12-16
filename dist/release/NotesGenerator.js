const SHORT_HASH_LENGTH = 7;
const BREAKING_CHANGES = 'BREAKING CHANGES';
const RELEASE_AS = /release-as:\s*\w*@?([0-9]+\.[0-9]+\.[0-9a-z]+(-[0-9a-z.]+)?)\s*/i;
const ISSUE = /(#)([a-z0-9]+)/g;
const USER = /`[^`]*`|\B@([a-z0-9](?:-?[a-z0-9/]){0,38})/g;
export function generateNotes(commits, context, types) {
    const linkCompare = context.linkCompare ?? Boolean(context.previousTag);
    const linkReferences = context.linkReferences ?? Boolean(context.location.repository);
    const date = context.date ?? new Date().toISOString().slice(0, 10);
    const { host, owner, repository } = context.location;
    const compareUrl = `${host}/${owner}/${repository}/compare/${context.previousTag}...${context.currentTag}`;
    const notesCommits = commits.map(commit => toNotesCommit(commit, types, context.location))
        .filter(commit => commit !== undefined);
    const groups = groupBySection(notesCommits, types);
    const breakingChanges = notesCommits.flatMap(commit => commit.notes.map(text => renderNote(commit.scope, text)));
    let notes = `## ${linkCompare ? `[${context.version}](${compareUrl})` : context.version} (${date})\n`;
    if (breakingChanges.length > 0) {
        notes += `\n### ⚠ ${BREAKING_CHANGES}\n\n${breakingChanges.join('')}`;
    }
    for (const [section, sectionCommits] of groups) {
        notes += '\n' + (section ? `### ${section}\n\n` : '');
        notes += sectionCommits.map(commit => renderCommit(commit, context.location, linkReferences)).join('');
    }
    return notes.trim() + '\n';
}
function toNotesCommit(commit, types, location) {
    const typeKey = (commit.revert ? 'revert' : commit.type ?? '').toLowerCase();
    const entry = types.find(type => type.type === typeKey);
    const releaseAs = RELEASE_AS.test(commit.footer ?? '') || RELEASE_AS.test(commit.body ?? '');
    const shown = commit.notes.length > 0 || releaseAs;
    if (!shown && (entry === undefined || entry.hidden)) {
        return undefined;
    }
    const linkedIssues = [];
    const subject = commit.subject === null ? commit.header : linkSubject(commit.subject, location, linkedIssues);
    return {
        section: entry ? entry.section ?? '' : commit.type ?? '',
        scope: commit.scope === '*' ? '' : commit.scope ?? '',
        subject,
        shortHash: commit.hash.slice(0, SHORT_HASH_LENGTH),
        hash: commit.hash,
        references: commit.references.filter(reference => !linkedIssues.includes(reference.prefix + reference.issue)),
        notes: commit.notes.map(note => note.text)
    };
}
function linkSubject(subject, location, linkedIssues) {
    const linked = subject.replace(ISSUE, (_, prefix, issue) => {
        linkedIssues.push(prefix + issue);
        return `[${prefix}${issue}](${issueUrl(location, null, null, issue)})`;
    });
    return linked.replace(USER, (match, user) => {
        if (!user) {
            return match;
        }
        return user.includes('/') ? `@${user}` : `[@${user}](${location.host}/${user})`;
    });
}
function groupBySection(commits, types) {
    const groups = new Map();
    for (const commit of commits) {
        const group = groups.get(commit.section) ?? [];
        group.push(commit);
        groups.set(commit.section, group);
    }
    const order = types.map(type => type.section).filter(section => section !== undefined);
    groups.forEach(group => group.sort((a, b) => (a.scope + a.subject).localeCompare(b.scope + b.subject)));
    return [...groups.entries()].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
}
function renderNote(scope, text) {
    return `* ${scope ? `**${scope}:** ` : ''}${text}\n`;
}
function renderCommit(commit, location, linkReferences) {
    const commitUrl = `${location.host}/${location.owner}/${location.repository}/commit/${commit.hash}`;
    let line = `*${commit.scope ? ` **${commit.scope}:**` : ''} ${commit.subject}`;
    line += linkReferences ? ` ([${commit.shortHash}](${commitUrl}))` : ` ${commit.shortHash}`;
    if (commit.references.length > 0) {
        line += ', closes' + commit.references.map(reference => ' ' + renderReference(reference, location, linkReferences)).join('');
    }
    return line + '\n';
}
function renderReference(reference, location, linkReferences) {
    const { owner, repository, prefix, issue } = reference;
    const text = `${owner ? `${owner}/` : ''}${repository ?? ''}${prefix}${issue}`;
    if (!linkReferences) {
        return text;
    }
    return `[${text}](${issueUrl(location, reference.owner, reference.repository, reference.issue)})`;
}
function issueUrl(location, owner, repo, issue) {
    return `${location.host}/${owner ?? location.owner}/${repo ?? location.repository}/issues/${issue}`;
}
