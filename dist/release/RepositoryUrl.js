import { format } from 'node:url';
const GITHUB_ACTIONS = ['close', 'closes', 'closed', 'fix', 'fixes', 'fixed', 'resolve', 'resolves', 'resolved'];
const GITLAB_ACTIONS = ['close', 'closes', 'closed', 'closing', 'fix', 'fixes', 'fixed', 'fixing'];
const DEFAULT_ACTIONS = [...GITLAB_ACTIONS, 'resolve', 'resolves', 'resolved', 'resolving'];
const HOST_ACTIONS = {
    'github.com': GITHUB_ACTIONS,
    'gitlab.com': GITLAB_ACTIONS,
};
const SCP_URL = /^(?!.+:\/\/)(?:(?<auth>.*)@)?(?<host>.*?):(?<path>.*)$/;
export function getReferenceActions(hostname) {
    return HOST_ACTIONS[hostname] ?? DEFAULT_ACTIONS;
}
export function parseRepositoryUrl(repositoryUrl) {
    const url = repositoryUrl.replace(/\.git$/i, '');
    const scp = SCP_URL.exec(url)?.groups;
    const parsed = new URL(scp ? `ssh://${scp['auth'] ? `${scp['auth']}@` : ''}${scp['host']}/${scp['path']}` : url);
    const port = parsed.protocol.includes('ssh') ? '' : parsed.port;
    const protocol = /http[^s]/.test(parsed.protocol) ? 'http' : 'https';
    const [, owner = '', repository = ''] = /^\/([^/]+)?\/?(.+)?$/.exec(parsed.pathname) ?? [];
    return {
        hostname: parsed.hostname,
        host: format({ protocol, hostname: parsed.hostname, port }),
        owner,
        repository
    };
}
export function toAuthUrl(repositoryUrl, env) {
    const url = repositoryUrl.replace(/^git\+(https?:)/, '$1');
    const token = env['GH_TOKEN'] || env['GITHUB_TOKEN'];
    if (!token || !/^https?:\/\//.test(url)) {
        return url;
    }
    const parsed = new URL(url);
    parsed.username = 'x-access-token';
    parsed.password = token;
    return parsed.toString();
}
