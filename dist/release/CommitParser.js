const HEADER = /^(\w*)(?:\((.*)\))?!?: (.*)$/;
const BREAKING_HEADER = /^(\w*)(?:\((.*)\))?!: (.*)$/;
const NOTE = /^[\s|*]*(BREAKING CHANGE|BREAKING-CHANGE)[:\s]+(.*)/i;
const REVERT = /^(?:Revert|revert:)\s"?([\s\S]+?)"?\s*This reverts commit (\w*)\./i;
const GPG_LINE = /^\s*gpg:/;
const URL = /\b(?:https?):\/\/(?:www\.)?([-a-zA-Z0-9@:%_+.~#?&//=])+\b/;
export class CommitParser {
    actions;
    constructor(referenceActions) {
        const actions = referenceActions.map(escapeRegExp).join('|');
        this.actions = new RegExp(`(${actions})(?:\\s+(.*?))(?=(?:${actions})|$)`, 'gi');
    }
    parse(commit) {
        const lines = trimNewLines(commit.message).split(/\r?\n/).filter(line => !GPG_LINE.test(line));
        const header = lines[0] ?? '';
        const [, type = null, scope = null, subject = null] = BREAKING_HEADER.exec(header) ?? HEADER.exec(header) ?? [];
        const parsed = {
            ...commit,
            header,
            type: type || null,
            scope: scope || null,
            subject: subject || null,
            body: null,
            footer: null,
            notes: [],
            references: this.parseReferences(header),
            revert: null
        };
        this.parseBodyAndFooter(parsed, lines.slice(1));
        if (parsed.notes.length === 0 && BREAKING_HEADER.test(header)) {
            parsed.notes.push({ title: 'BREAKING CHANGE', text: subject ?? '' });
        }
        const revert = REVERT.exec(commit.message);
        if (revert) {
            parsed.revert = { header: revert[1] || null, hash: revert[2] || null };
        }
        return this.cleanup(parsed);
    }
    parseBodyAndFooter(commit, lines) {
        const cursor = { lines, index: 0 };
        let isBody = true;
        while (cursor.index < lines.length) {
            if (this.parseNote(commit, cursor)) {
                isBody = false;
            }
            if (cursor.index >= lines.length) {
                break;
            }
            const line = lines[cursor.index++];
            const references = this.parseReferences(line);
            if (references.length === 0 && isBody) {
                commit.body = appendLine(commit.body, line);
            }
            else {
                isBody = false;
                commit.references.push(...references);
                commit.footer = appendLine(commit.footer, line);
            }
        }
    }
    parseNote(commit, cursor) {
        const { lines } = cursor;
        const noteMatch = NOTE.exec(lines[cursor.index]);
        if (!noteMatch) {
            return false;
        }
        const note = { title: noteMatch[1], text: noteMatch[2] };
        commit.notes.push(note);
        commit.footer = appendLine(commit.footer, lines[cursor.index++]);
        while (cursor.index < lines.length) {
            if (this.parseNote(commit, cursor)) {
                return true;
            }
            const line = lines[cursor.index++];
            const references = this.parseReferences(line);
            commit.footer = appendLine(commit.footer, line);
            if (references.length > 0) {
                commit.references.push(...references);
                break;
            }
            note.text = appendLine(note.text, line);
        }
        return true;
    }
    parseReferences(line) {
        const actions = new RegExp(this.actions.source, this.actions.flags);
        const sentences = actions.test(line) ? new RegExp(this.actions.source, this.actions.flags) : /()(.+)/gi;
        const references = [];
        for (const [, action, sentence = ''] of line.matchAll(sentences)) {
            if (URL.test(sentence)) {
                continue;
            }
            const parts = /(?:.*?)??\s*([\w\-./]*?)??(#)([\w-]+)(?=\s|$|[,;)\]])/gi;
            for (const [raw, repository = null, prefix, issue] of sentence.matchAll(parts)) {
                const slash = repository?.indexOf('/') ?? -1;
                references.push({
                    raw,
                    action: action || null,
                    owner: slash === -1 ? null : repository.slice(0, slash),
                    repository: slash === -1 ? repository : repository.slice(slash + 1),
                    prefix: prefix,
                    issue: issue
                });
            }
        }
        return references;
    }
    cleanup(commit) {
        commit.body = trimNewLines(commit.body ?? '') || null;
        commit.footer = trimNewLines(commit.footer ?? '') || null;
        commit.notes.forEach(note => note.text = trimNewLines(note.text));
        const seen = new Set();
        commit.references = commit.references.filter((reference) => {
            const key = `${reference.action} ${reference.raw}`.toLowerCase();
            return !seen.has(key) && seen.add(key);
        });
        return commit;
    }
}
function trimNewLines(text) {
    return text.replace(/^[\r\n]+/, '').replace(/[\r\n]+$/, '');
}
function appendLine(text, line) {
    return text ? `${text}\n${line}` : line;
}
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
