import { format } from 'node:url'

/** Repository location for links in release notes: `${host}/${owner}/${repository}/commit/${hash}` */
export type RepositoryLocation = {
  hostname: string
  host: string // protocol and hostname, ex: https://github.com
  owner: string
  repository: string
}

// words before an issue reference in a commit message (`closes #12`), per hosting service
const GITHUB_ACTIONS = ['close', 'closes', 'closed', 'fix', 'fixes', 'fixed', 'resolve', 'resolves', 'resolved']
const GITLAB_ACTIONS = ['close', 'closes', 'closed', 'closing', 'fix', 'fixes', 'fixed', 'fixing']
const DEFAULT_ACTIONS = [...GITLAB_ACTIONS, 'resolve', 'resolves', 'resolved', 'resolving']
const HOST_ACTIONS: Record<string, string[]> = {
  'github.com': GITHUB_ACTIONS,
  'gitlab.com': GITLAB_ACTIONS,
}

// scp-like syntax: git@github.com:owner/repo
const SCP_URL = /^(?!.+:\/\/)(?:(?<auth>.*)@)?(?<host>.*?):(?<path>.*)$/

export function getReferenceActions(hostname: string): string[] {
  return HOST_ACTIONS[hostname] ?? DEFAULT_ACTIONS
}

/** Repository parts for links in notes, same rules as semantic-release: any scheme becomes https, `.git` is dropped */
export function parseRepositoryUrl(repositoryUrl: string): RepositoryLocation {
  const url = repositoryUrl.replace(/\.git$/i, '')
  const scp = SCP_URL.exec(url)?.groups
  const parsed = new URL(scp ? `ssh://${scp['auth'] ? `${scp['auth']}@` : ''}${scp['host']}/${scp['path']}` : url)
  const port = parsed.protocol.includes('ssh') ? '' : parsed.port
  const protocol = /http[^s]/.test(parsed.protocol) ? 'http' : 'https'
  const [, owner = '', repository = ''] = /^\/([^/]+)?\/?(.+)?$/.exec(parsed.pathname) ?? []
  return {
    hostname: parsed.hostname,
    host: format({ protocol, hostname: parsed.hostname, port }),
    owner,
    repository
  }
}

/**
 * URL for git network calls: http(s) URL gets the GitHub token (GH_TOKEN or GITHUB_TOKEN) when one is set,
 * so a private repository is readable even if checkout did not persist credentials
 */
export function toAuthUrl(repositoryUrl: string, env: NodeJS.ProcessEnv): string {
  const url = repositoryUrl.replace(/^git\+(https?:)/, '$1')
  const token = env['GH_TOKEN'] || env['GITHUB_TOKEN']
  if (!token || !/^https?:\/\//.test(url)) {
    return url
  }
  const parsed = new URL(url)
  parsed.username = 'x-access-token'
  parsed.password = token
  return parsed.toString()
}
