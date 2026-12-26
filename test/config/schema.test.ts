import fs from 'node:fs'
import { Ajv } from 'ajv'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { parseConfig } from '../../src/config/ConfigFile.js'

// release.schema.json is published for editors (yaml-language-server): it must accept what parseConfig accepts
// and reject what parseConfig rejects, except for the checks that need the other layers (release of a new type)
const schema = JSON.parse(fs.readFileSync('release.schema.json', 'utf8'))
const validate = new Ajv({ strict: true, allErrors: true }).compile(schema)

function accepted(yaml: string): boolean {
  try {
    parseConfig(yaml, 'x')
    return true
  } catch {
    return false
  }
}

describe('release.schema.json', () => {
  it.each([
    `
branches:
  - main
  - { name: next, prerelease: beta, channel: false }
  - { name: legacy, range: 1.x.x, channel: lts }
  - { name: alpha, prerelease: true }
types:
  feat: { release: minor, section: Features }
  perf: false
  chore: { release: patch }
  style: { section: false }
  docs: { section: Docs }
rules:
  - { type: feat, scope: ui, release: patch }
  - { scope: deps, release: false }
breaking: minor
tag-format: \${version}
floating-tags: false
changelog:
  file: HISTORY.md
  title: ''
dev-branch-prefix: ''
release-gh: false
update-version-in-manifest: false
`,
    'changelog: false',
    'types: { deps: { release: patch, section: Dependencies } }',
    'foo: 1',
    'branches: main',
    'branches: [{ prerelease: beta }]',
    'branches: [{ name: next, pre: beta }]',
    'branches: [{ name: next, channel: true }]',
    'types: [feat]',
    'types: { feat: minor }',
    'types: { feat: { release: big } }',
    'types: { feat: { section: 1 } }',
    'rules: [{ type: feat, release: patch }]',
    'rules: [{ scope: ui }]',
    'rules: [{ scope: ui, release: patch, section: x }]',
    'breaking: false',
    'tag-format: ""',
    'tag-format: release',
    'floating-tags: yes',
    'dev-branch-prefix: 1',
    'release-gh: yes',
    'update-version-in-manifest: 1',
    'changelog: CHANGELOG.md',
    'changelog: { path: x }',
    '- a\n- b',
  ])('should agree with parseConfig on %j', (yaml) => {
    expect(validate(parse(yaml)), JSON.stringify(validate.errors)).toBe(accepted(yaml))
  })
})
