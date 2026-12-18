import type { CommitTypeSpec } from '../config/Config.js'
import type { ParsedCommit, Reference } from './CommitParser.js'
import { commitType } from './ReleaseAnalyzer.js'
import type { RepositoryLocation } from './RepositoryUrl.js'

export type NotesContext = {
  version: string
  previousTag?: string
  currentTag: string
  location: RepositoryLocation
  linkCompare?: boolean // default: when there is a previous tag
  linkReferences?: boolean // default: when the repository is known
  date?: string // yyyy-mm-dd, default today (UTC)
}

type NotesCommit = {
  section: string
  scope: string
  subject: string
  shortHash: string
  hash: string
  references: Reference[]
  notes: string[] // breaking changes
}

const SHORT_HASH_LENGTH = 7
const BREAKING_CHANGES = 'BREAKING CHANGES'
const RELEASE_AS = /release-as:\s*\w*@?([0-9]+\.[0-9]+\.[0-9a-z]+(-[0-9a-z.]+)?)\s*/i
const ISSUE = /(#)([a-z0-9]+)/g
const USER = /`[^`]*`|\B@([a-z0-9](?:-?[a-z0-9/]){0,38})/g

/**
 * Release notes in Markdown, the same text as the conventionalcommits preset of conventional-changelog produces:
 * header with a compare link, breaking changes, then a section per commit type in the order of `types`
 */
export function generateNotes(
  commits: ParsedCommit[], context: NotesContext, types: Record<string, CommitTypeSpec>
): string {
  const linkCompare = context.linkCompare ?? Boolean(context.previousTag)
  const linkReferences = context.linkReferences ?? Boolean(context.location.repository)
  const date = context.date ?? new Date().toISOString().slice(0, 10)
  const { host, owner, repository } = context.location
  const compareUrl = `${host}/${owner}/${repository}/compare/${context.previousTag}...${context.currentTag}`

  const notesCommits = commits.map(commit => toNotesCommit(commit, types, context.location))
    .filter(commit => commit !== undefined)
  const groups = groupBySection(notesCommits, types)
  const breakingChanges = notesCommits.flatMap(commit => commit.notes.map(text => renderNote(commit.scope, text)))

  let notes = `## ${linkCompare ? `[${context.version}](${compareUrl})` : context.version} (${date})\n`
  if (breakingChanges.length > 0) {
    notes += `\n### ⚠ ${BREAKING_CHANGES}\n\n${breakingChanges.join('')}`
  }
  for (const [section, sectionCommits] of groups) {
    notes += '\n' + (section ? `### ${section}\n\n` : '')
    notes += sectionCommits.map(commit => renderCommit(commit, context.location, linkReferences)).join('')
  }
  return notes.trim() + '\n'
}

/**
 * Commit as shown in notes, undefined if hidden: not conventional or of a type w/o section, and not breaking.
 * A shown commit of a type w/o section goes under the type name
 */
function toNotesCommit(
  commit: ParsedCommit, types: Record<string, CommitTypeSpec>, location: RepositoryLocation
): NotesCommit | undefined {
  const type = commitType(commit)
  const section = types[type ?? '']?.section
  const releaseAs = RELEASE_AS.test(commit.footer ?? '') || RELEASE_AS.test(commit.body ?? '')
  const shown = commit.notes.length > 0 || releaseAs
  if (!shown && section === undefined) {
    return undefined
  }
  const linkedIssues: string[] = []
  const subject = commit.subject === null ? commit.header : linkSubject(commit.subject, location, linkedIssues)
  return {
    section: section ?? type ?? '',
    scope: commit.scope === '*' ? '' : commit.scope ?? '',
    subject,
    shortHash: commit.hash.slice(0, SHORT_HASH_LENGTH),
    hash: commit.hash,
    // references already linked in the subject are not repeated after it
    references: commit.references.filter(reference => !linkedIssues.includes(reference.prefix + reference.issue)),
    notes: commit.notes.map(note => note.text)
  }
}

/** Issue references (#12) and user mentions (@user) in the subject become links */
function linkSubject(subject: string, location: RepositoryLocation, linkedIssues: string[]): string {
  const linked = subject.replace(ISSUE, (_, prefix: string, issue: string) => {
    linkedIssues.push(prefix + issue)
    return `[${prefix}${issue}](${issueUrl(location, null, null, issue)})`
  })
  return linked.replace(USER, (match, user?: string) => {
    if (!user) {
      return match
    }
    return user.includes('/') ? `@${user}` : `[@${user}](${location.host}/${user})`
  })
}

/** Commits by section, sorted within a section by scope and subject, sections in the order of `types` */
function groupBySection(commits: NotesCommit[], types: Record<string, CommitTypeSpec>): [string, NotesCommit[]][] {
  const groups = new Map<string, NotesCommit[]>()
  for (const commit of commits) {
    const group = groups.get(commit.section) ?? []
    group.push(commit)
    groups.set(commit.section, group)
  }
  const order = Object.values(types).map(type => type.section).filter(section => section !== undefined)
  groups.forEach(group => group.sort((a, b) => (a.scope + a.subject).localeCompare(b.scope + b.subject)))
  return [...groups.entries()].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
}

function renderNote(scope: string, text: string): string {
  return `* ${scope ? `**${scope}:** ` : ''}${text}\n`
}

function renderCommit(commit: NotesCommit, location: RepositoryLocation, linkReferences: boolean): string {
  const commitUrl = `${location.host}/${location.owner}/${location.repository}/commit/${commit.hash}`
  let line = `*${commit.scope ? ` **${commit.scope}:**` : ''} ${commit.subject}`
  line += linkReferences ? ` ([${commit.shortHash}](${commitUrl}))` : ` ${commit.shortHash}`
  if (commit.references.length > 0) {
    line += ', closes' + commit.references.map(reference => ' ' + renderReference(reference, location, linkReferences)).join('')
  }
  return line + '\n'
}

function renderReference(reference: Reference, location: RepositoryLocation, linkReferences: boolean): string {
  const { owner, repository, prefix, issue } = reference
  const text = `${owner ? `${owner}/` : ''}${repository ?? ''}${prefix}${issue}`
  if (!linkReferences) {
    return text
  }
  return `[${text}](${issueUrl(location, reference.owner, reference.repository, reference.issue)})`
}

/** Issue of this repository, or of another one when the reference names it (`owner/repo#12`) */
function issueUrl(location: RepositoryLocation, owner: string | null, repo: string | null, issue: string): string {
  return `${location.host}/${owner ?? location.owner}/${repo ?? location.repository}/issues/${issue}`
}
