import { describe, expect, it } from 'vitest'
import { getReferenceActions, parseRepositoryUrl, toAuthUrl } from '../../src/release/RepositoryUrl.js'

describe('RepositoryUrl', () => {
  describe('parseRepositoryUrl', () => {
    it.each([
      'https://github.com/my-company/my-repo.git',
      'https://github.com/my-company/my-repo',
      'git+https://github.com/my-company/my-repo.git',
      'git@github.com:my-company/my-repo.git',
      'ssh://git@github.com/my-company/my-repo.git',
    ])('%s -> https://github.com/my-company/my-repo', (url) => {
      expect(parseRepositoryUrl(url)).toEqual({ hostname: 'github.com', host: 'https://github.com', owner: 'my-company', repository: 'my-repo' })
    })

    it('should keep http and a port', () => {
      expect(parseRepositoryUrl('http://git.example.com:8080/team/repo.git').host).toBe('http://git.example.com:8080')
    })

    it('should parse a file URL (local tests)', () => {
      expect(parseRepositoryUrl('file:///tmp/origin.git')).toEqual({ hostname: '', host: 'https:', owner: 'tmp', repository: 'origin' })
    })
  })

  describe('toAuthUrl', () => {
    it('should add the token to an https URL', () => {
      expect(toAuthUrl('https://github.com/my-company/my-repo.git', { GITHUB_TOKEN: 'secret' })).toBe('https://x-access-token:secret@github.com/my-company/my-repo.git')
      expect(toAuthUrl('git+https://github.com/my-company/my-repo', { GH_TOKEN: 'secret' })).toBe('https://x-access-token:secret@github.com/my-company/my-repo')
    })

    it('should keep the URL w/o a token or for other protocols', () => {
      expect(toAuthUrl('https://github.com/my-company/my-repo', {})).toBe('https://github.com/my-company/my-repo')
      expect(toAuthUrl('git@github.com:my-company/my-repo.git', { GH_TOKEN: 'secret' })).toBe('git@github.com:my-company/my-repo.git')
      expect(toAuthUrl('file:///tmp/origin.git', { GH_TOKEN: 'secret' })).toBe('file:///tmp/origin.git')
    })
  })

  it('should know the reference actions of GitHub', () => {
    expect(getReferenceActions('github.com')).toContain('resolves')
    expect(getReferenceActions('github.com')).not.toContain('closing')
    expect(getReferenceActions('')).toContain('closing')
  })
})
