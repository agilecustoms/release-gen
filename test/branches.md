Integration tests release from a local 'origin' repo (created in [globalSetup.ts](integration/globalSetup.ts))
with these branches:

**int-test050**
latest tag: v0.5.0

**bare-tags**
forked from main before v1.1.1
latest tag: 0.9.0 (no `v` prefix, for tests with `tagFormat` `${version}`)

**main**
latest tag: v4.0.0 (also has v1.1.1, v2.0.0, v3.1.2)

**1.x.x**
forked from main at v1.1.1
latest tag v1.3.0

**1.2.x**
forked from 1.x.x at v1.2.0
latest tag: v1.2.1

**test-next**
Branch for testing next major releases
forked from main at v3.1.2
latest tag: v3.1.2

**test-beta**
Branch for testing a prerelease that continues an earlier one
forked from main at v3.1.2
latest tag: v4.0.0-beta.1 with git note `{"channels":["test-beta"]}` (ref `semantic-release`),
as the release action writes for a prerelease
