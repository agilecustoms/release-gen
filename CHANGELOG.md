# Changelog

## [7.0.2](https://github.com/agilecustoms/release-gen/compare/v7.0.1...v7.0.2) (2026-12-31)

### Miscellaneous

* use RegExp.escape and Map.groupBy instead of own code ([7c4b377](https://github.com/agilecustoms/release-gen/commit/7c4b377a7e7ca48fc6c2c40354fd291dad64bbbf))


## [7.0.1](https://github.com/agilecustoms/release-gen/compare/v7.0.0...v7.0.1) (2026-12-26)

### Miscellaneous

* release@v7 instead of the beta channel ([40e59c0](https://github.com/agilecustoms/release-gen/commit/40e59c0e366c8bf1883080cf61d0a6317a69e131))


## [7.0.0](https://github.com/agilecustoms/release-gen/compare/v6.0.0...v7.0.0) (2026-12-26)

### ⚠ BREAKING CHANGES

* output config (effective configuration as JSON) replaces release_gh, input dev_release
* inputs tag_format, floating_tags, changelog_file, changelog_title removed, set the keys in config
* release_channel input removed, an explicit version takes the channel of its branch in branches; output changelog_file
* .releaserc.json and the inputs release_branches, release_plugins are not read, the configuration is .release.yml

### Features

* .releaserc.json and the inputs release_branches, release_plugins are not read, the configuration is .release.yml ([2ca1cde](https://github.com/agilecustoms/release-gen/commit/2ca1cde3cd9a2185cad3b62ce5449476cc3cc513))
* dev-branch-prefix key of the configuration ([a286921](https://github.com/agilecustoms/release-gen/commit/a286921f083edb7c577b91314708bf30a72871c9))
* inputs tag_format, floating_tags, changelog_file, changelog_title removed, set the keys in config ([8d5ad52](https://github.com/agilecustoms/release-gen/commit/8d5ad522b57dc1298be537e40267e4040ef4b2d8))
* output config (effective configuration as JSON) replaces release_gh, input dev_release ([5d177bc](https://github.com/agilecustoms/release-gen/commit/5d177bccd129f8e01bf8827bb9051b75b47ac35f))
* release_channel input removed, an explicit version takes the channel of its branch in branches; output changelog_file ([23f3595](https://github.com/agilecustoms/release-gen/commit/23f3595b31c8a255c5e611d22c45329bf2d8845b))
* release-gh key of the configuration and output release_gh ([9eb6394](https://github.com/agilecustoms/release-gen/commit/9eb63946f05113978446ea9ef52c86bf1b992bd7))
* update-version-in-manifest key of the configuration ([9021a0d](https://github.com/agilecustoms/release-gen/commit/9021a0d2158e9732da48c5aafbd5916727104545))

### Bug Fixes

* clear errors for a missing checkout and a run on a tag (detached HEAD) ([021d04d](https://github.com/agilecustoms/release-gen/commit/021d04d810c8c11d8593ca39755196f7ea80939c))
* create the directory of a new changelog file (docs/CHANGELOG.md) ([e34cf3a](https://github.com/agilecustoms/release-gen/commit/e34cf3afe29737f1a58db4d526739b87dbcf73b6))
* fail before publishing if the git tag of the next version already exists ([20a0284](https://github.com/agilecustoms/release-gen/commit/20a028445455bb5c891ccd3ea1ff953c3345f7d1))
* reject a channel that is a version tag, its channel tag moved the release tag ([654494a](https://github.com/agilecustoms/release-gen/commit/654494a4fd135ec588431bd2e7da2229403e734a))
* version-bump w/o a git commit, it failed on runners w/o git identity ([4caf403](https://github.com/agilecustoms/release-gen/commit/4caf40332408921c66c7364dbea14ae96f90dcb5))

### Build System

* lefthook.yml maps changed files to lint and test targets ([e4b8144](https://github.com/agilecustoms/release-gen/commit/e4b81445f64a59e3ead4dc36ae4ff2b1ee0b73ac))
* lint target renamed to lint-app [skip ci] ([3dbec48](https://github.com/agilecustoms/release-gen/commit/3dbec4855e0348751ac9dc14b18aba8e2648bac7))
* release@v6 instead of the beta channel ([4523dd0](https://github.com/agilecustoms/release-gen/commit/4523dd0c448e4e8b0f094e0de107a9171944b04c))

### Miscellaneous

* release@beta to test release v7 ([2a5d2f1](https://github.com/agilecustoms/release-gen/commit/2a5d2f14c505c8077776ee1f0cc8e24754dca8d1))
* remove a redundant error cast ([8acc87f](https://github.com/agilecustoms/release-gen/commit/8acc87fe0c38de43dc01eaf26e9b54afc1b75f56))


## [7.0.0-beta.15](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.14...v7.0.0-beta.15) (2026-12-21)

### Build System

* lefthook.yml maps changed files to lint and test targets ([e4b8144](https://github.com/agilecustoms/release-gen/commit/e4b81445f64a59e3ead4dc36ae4ff2b1ee0b73ac))
* lint target renamed to lint-app [skip ci] ([3dbec48](https://github.com/agilecustoms/release-gen/commit/3dbec4855e0348751ac9dc14b18aba8e2648bac7))


## [7.0.0-beta.14](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.13...v7.0.0-beta.14) (2026-12-20)

### Miscellaneous

* remove a redundant error cast ([8acc87f](https://github.com/agilecustoms/release-gen/commit/8acc87fe0c38de43dc01eaf26e9b54afc1b75f56))


## [7.0.0-beta.13](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.12...v7.0.0-beta.13) (2026-12-20)

### Bug Fixes

* reject a channel that is a version tag, its channel tag moved the release tag ([654494a](https://github.com/agilecustoms/release-gen/commit/654494a4fd135ec588431bd2e7da2229403e734a))


## [7.0.0-beta.12](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.11...v7.0.0-beta.12) (2026-12-20)

### Bug Fixes

* clear errors for a missing checkout and a run on a tag (detached HEAD) ([021d04d](https://github.com/agilecustoms/release-gen/commit/021d04d810c8c11d8593ca39755196f7ea80939c))


## [7.0.0-beta.11](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.10...v7.0.0-beta.11) (2026-12-20)

### Bug Fixes

* create the directory of a new changelog file (docs/CHANGELOG.md) ([e34cf3a](https://github.com/agilecustoms/release-gen/commit/e34cf3afe29737f1a58db4d526739b87dbcf73b6))


## [7.0.0-beta.10](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.9...v7.0.0-beta.10) (2026-12-20)

### Bug Fixes

* fail before publishing if the git tag of the next version already exists ([20a0284](https://github.com/agilecustoms/release-gen/commit/20a028445455bb5c891ccd3ea1ff953c3345f7d1))


## [7.0.0-beta.9](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.8...v7.0.0-beta.9) (2026-12-20)

### Bug Fixes

* version-bump w/o a git commit, it failed on runners w/o git identity ([4caf403](https://github.com/agilecustoms/release-gen/commit/4caf40332408921c66c7364dbea14ae96f90dcb5))


## [7.0.0-beta.8](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.7...v7.0.0-beta.8) (2026-12-19)

### Miscellaneous

* release@beta to test release v7 ([2a5d2f1](https://github.com/agilecustoms/release-gen/commit/2a5d2f14c505c8077776ee1f0cc8e24754dca8d1))


## [7.0.0-beta.7](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.6...v7.0.0-beta.7) (2026-12-19)

### Features

* dev-branch-prefix key of the configuration ([a286921](https://github.com/agilecustoms/release-gen/commit/a286921f083edb7c577b91314708bf30a72871c9))


## [7.0.0-beta.6](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.5...v7.0.0-beta.6) (2026-12-19)

### Features

* update-version-in-manifest key of the configuration ([9021a0d](https://github.com/agilecustoms/release-gen/commit/9021a0d2158e9732da48c5aafbd5916727104545))


## [7.0.0-beta.5](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.4...v7.0.0-beta.5) (2026-12-19)

### ⚠ BREAKING CHANGES

* output config (effective configuration as JSON) replaces release_gh, input dev_release

### Features

* output config (effective configuration as JSON) replaces release_gh, input dev_release ([5d177bc](https://github.com/agilecustoms/release-gen/commit/5d177bccd129f8e01bf8827bb9051b75b47ac35f))


## [7.0.0-beta.4](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.3...v7.0.0-beta.4) (2026-12-19)

### ⚠ BREAKING CHANGES

* inputs tag_format, floating_tags, changelog_file, changelog_title removed, set the keys in config

### Features

* inputs tag_format, floating_tags, changelog_file, changelog_title removed, set the keys in config ([8d5ad52](https://github.com/agilecustoms/release-gen/commit/8d5ad522b57dc1298be537e40267e4040ef4b2d8))


## [7.0.0-beta.3](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.2...v7.0.0-beta.3) (2026-12-19)

### Features

* release-gh key of the configuration and output release_gh ([9eb6394](https://github.com/agilecustoms/release-gen/commit/9eb63946f05113978446ea9ef52c86bf1b992bd7))


## [7.0.0-beta.2](https://github.com/agilecustoms/release-gen/compare/v7.0.0-beta.1...v7.0.0-beta.2) (2026-12-19)

### ⚠ BREAKING CHANGES

* release_channel input removed, an explicit version takes the channel of its branch in branches; output changelog_file

### Features

* release_channel input removed, an explicit version takes the channel of its branch in branches; output changelog_file ([23f3595](https://github.com/agilecustoms/release-gen/commit/23f3595b31c8a255c5e611d22c45329bf2d8845b))


## [7.0.0-beta.1](https://github.com/agilecustoms/release-gen/compare/v6.0.1-beta.1...v7.0.0-beta.1) (2026-12-19)

### ⚠ BREAKING CHANGES

* .releaserc.json and the inputs release_branches, release_plugins are not read, the configuration is .release.yml

### Features

* .releaserc.json and the inputs release_branches, release_plugins are not read, the configuration is .release.yml ([2ca1cde](https://github.com/agilecustoms/release-gen/commit/2ca1cde3cd9a2185cad3b62ce5449476cc3cc513))


## [6.0.1-beta.1](https://github.com/agilecustoms/release-gen/compare/v6.0.0...v6.0.1-beta.1) (2026-12-19)

### Build System

* release@v6 instead of the beta channel ([4523dd0](https://github.com/agilecustoms/release-gen/commit/4523dd0c448e4e8b0f094e0de107a9171944b04c))


## [6.0.0](https://github.com/agilecustoms/release-gen/compare/v5.0.17...v6.0.0) (2026-12-19)

### ⚠ BREAKING CHANGES

* release configuration model with the built-in types (feat minor; fix, perf, revert, build, docs, misc patch)
* own implementation of version and release notes generation, semantic-release removed

### Features

* .release.yml and the config input, merged over the old format and the built-in defaults ([0406a7d](https://github.com/agilecustoms/release-gen/commit/0406a7d3b5771a10affb33efe5744af3a657fe98))
* deprecation warning prints the old configuration as .release.yml ([191721d](https://github.com/agilecustoms/release-gen/commit/191721d8324e34b54ec5b9ffcbaad9e3d68c86c5))
* dry_run input and release.schema.json for .release.yml ([4d8c8ca](https://github.com/agilecustoms/release-gen/commit/4d8c8cac60c5986ccf289d3a283e671bda224c5a))
* own implementation of version and release notes generation, semantic-release removed ([f9ffa1b](https://github.com/agilecustoms/release-gen/commit/f9ffa1baffa36f337bc72544f1cb9458c2a00af2))
* release configuration model with the built-in types (feat minor; fix, perf, revert, build, docs, misc patch) ([d11d48b](https://github.com/agilecustoms/release-gen/commit/d11d48b38b1ac7b3a2bf2e0398db19154e308035))

### Bug Fixes

* explicit prerelease version (1.2.3-beta.1) gets no floating versions, only the channel tag ([9378708](https://github.com/agilecustoms/release-gen/commit/9378708a01dbf8cc8869e47d4177af00b311ac2c))

### Build System

* .release.yml replaces .releaserc.json, release@beta ([10b5b15](https://github.com/agilecustoms/release-gen/commit/10b5b15e7d6f5159bf9242226831a08cfd17a704))
* alias createRequire in the esbuild banner, a dependency may import the same name ([7bef346](https://github.com/agilecustoms/release-gen/commit/7bef3461c09419951de9058cd025bd39c2628d76))
* bundle the action with esbuild into one minified dist/index.js, nothing is installed at runtime ([94003ff](https://github.com/agilecustoms/release-gen/commit/94003ff805f36b3dd8078ca5fd32d5a7a09d08b0))
* dist includes the new src/release modules (release action commits only tracked files) ([3803536](https://github.com/agilecustoms/release-gen/commit/38035361b713ce9dc8809c6a6ec0f7c18d626c23))
* Node version in .node-version, workflow reads it via node-version-file ([56dbb75](https://github.com/agilecustoms/release-gen/commit/56dbb7596c2355ffabece6e23b2da74680f35551))
* release from the next branch too, as prerelease (beta) ([984db16](https://github.com/agilecustoms/release-gen/commit/984db161ce6c7e3ea20ff12258ff6ad11327bc52))

### Documentation

* README and action.yml describe .release.yml, the config and dry_run inputs, the deprecated inputs ([f09e65d](https://github.com/agilecustoms/release-gen/commit/f09e65d78189797a2781d22673a81f5694c74fe6))

### Miscellaneous

* built-in section of build is Build System, the conventional name ([02f1027](https://github.com/agilecustoms/release-gen/commit/02f102754cf93b2dcace1f3dd7ea561a2e3c1096))
* update dependencies ([a7e0907](https://github.com/agilecustoms/release-gen/commit/a7e0907339ef0956a5812a2a2d87fe042b05246e))


## [6.0.0-beta.11](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.10...v6.0.0-beta.11) (2026-12-18)

### Build System

* .release.yml replaces .releaserc.json, release@beta ([10b5b15](https://github.com/agilecustoms/release-gen/commit/10b5b15e7d6f5159bf9242226831a08cfd17a704))


## [6.0.0-beta.10](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.9...v6.0.0-beta.10) (2026-12-18)

### Documentation

* README and action.yml describe .release.yml, the config and dry_run inputs, the deprecated inputs ([f09e65d](https://github.com/agilecustoms/release-gen/commit/f09e65d78189797a2781d22673a81f5694c74fe6))

### Features

* deprecation warning prints the old configuration as .release.yml ([191721d](https://github.com/agilecustoms/release-gen/commit/191721d8324e34b54ec5b9ffcbaad9e3d68c86c5))
* dry_run input and release.schema.json for .release.yml ([4d8c8ca](https://github.com/agilecustoms/release-gen/commit/4d8c8cac60c5986ccf289d3a283e671bda224c5a))


## [6.0.0-beta.9](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.8...v6.0.0-beta.9) (2026-12-18)

### Features

* .release.yml and the config input, merged over the old format and the built-in defaults ([0406a7d](https://github.com/agilecustoms/release-gen/commit/0406a7d3b5771a10affb33efe5744af3a657fe98))

### Miscellaneous

* built-in section of build is Build System, the conventional name ([02f1027](https://github.com/agilecustoms/release-gen/commit/02f102754cf93b2dcace1f3dd7ea561a2e3c1096))


## [6.0.0-beta.8](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.7...v6.0.0-beta.8) (2026-12-18)

### ⚠ BREAKING CHANGES

* release configuration model with the built-in types (feat minor; fix, perf, revert, build, docs, misc patch)

### Features

* release configuration model with the built-in types (feat minor; fix, perf, revert, build, docs, misc patch) ([d11d48b](https://github.com/agilecustoms/release-gen/commit/d11d48b38b1ac7b3a2bf2e0398db19154e308035))


## [6.0.0-beta.7](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.6...v6.0.0-beta.7) (2026-12-17)

### Bug Fixes

* explicit prerelease version (1.2.3-beta.1) gets no floating versions, only the channel tag ([9378708](https://github.com/agilecustoms/release-gen/commit/9378708a01dbf8cc8869e47d4177af00b311ac2c))


## [6.0.0-beta.6](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.5...v6.0.0-beta.6) (2026-12-17)

### Dependencies update

* alias createRequire in the esbuild banner, a dependency may import the same name ([7bef346](https://github.com/agilecustoms/release-gen/commit/7bef3461c09419951de9058cd025bd39c2628d76))


## [6.0.0-beta.5](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.4...v6.0.0-beta.5) (2026-12-17)

### Dependencies update

* Node version in .node-version, workflow reads it via node-version-file ([56dbb75](https://github.com/agilecustoms/release-gen/commit/56dbb7596c2355ffabece6e23b2da74680f35551))


## [6.0.0-beta.4](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.3...v6.0.0-beta.4) (2026-12-16)

### Miscellaneous

* update dependencies ([a7e0907](https://github.com/agilecustoms/release-gen/commit/a7e0907339ef0956a5812a2a2d87fe042b05246e))


## [6.0.0-beta.3](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.2...v6.0.0-beta.3) (2026-12-16)

### Dependencies update

* bundle the action with esbuild into one minified dist/index.js, nothing is installed at runtime ([94003ff](https://github.com/agilecustoms/release-gen/commit/94003ff805f36b3dd8078ca5fd32d5a7a09d08b0))


## [6.0.0-beta.2](https://github.com/agilecustoms/release-gen/compare/v6.0.0-beta.1...v6.0.0-beta.2) (2026-12-16)

### Dependencies update

* dist includes the new src/release modules (release action commits only tracked files) ([3803536](https://github.com/agilecustoms/release-gen/commit/38035361b713ce9dc8809c6a6ec0f7c18d626c23))


## [6.0.0-beta.1](https://github.com/agilecustoms/release-gen/compare/v5.0.17...v6.0.0-beta.1) (2026-12-16)

### ⚠ BREAKING CHANGES

* own implementation of version and release notes generation, semantic-release removed

### Dependencies update

* release from the next branch too, as prerelease (beta) ([984db16](https://github.com/agilecustoms/release-gen/commit/984db161ce6c7e3ea20ff12258ff6ad11327bc52))

### Features

* own implementation of version and release notes generation, semantic-release removed ([f9ffa1b](https://github.com/agilecustoms/release-gen/commit/f9ffa1baffa36f337bc72544f1cb9458c2a00af2))


## [5.0.17](https://github.com/agilecustoms/release-gen/compare/v5.0.16...v5.0.17) (2026-12-16)

### Dependencies update

* release with GitHub App instead of PAT GH_PUBLIC_RELEASES_TOKEN ([7a249e0](https://github.com/agilecustoms/release-gen/commit/7a249e03a1c6561717f6e5139fecb4a200b1735b))


## [5.0.16](https://github.com/agilecustoms/release-gen/compare/v5.0.15...v5.0.16) (2026-12-16)

### Dependencies update

* distinct CI job summary titles per test kind, no error annotations from expected-failure tests ([c69fa51](https://github.com/agilecustoms/release-gen/commit/c69fa51f651900ad8eb002100ec79a1ff01e0a12))


## [5.0.15](https://github.com/agilecustoms/release-gen/compare/v5.0.14...v5.0.15) (2026-12-16)

### Miscellaneous

* integration tests for changelog, release_plugins input, tag_format, default branches and more error paths ([b51a3ce](https://github.com/agilecustoms/release-gen/commit/b51a3ce0a7fea6a3965e9b052e6453616964d555))


## [5.0.14](https://github.com/agilecustoms/release-gen/compare/v5.0.13...v5.0.14) (2026-12-15)

### Miscellaneous

* stub @semantic-release/npm (never loaded), drops bundled npm with 28 known vulnerabilities ([cc2d211](https://github.com/agilecustoms/release-gen/commit/cc2d2110b6a5b004c747db5c2a272ca1f682882f))
* use the @semantic-release/npm stub (npm override), completes cc2d211 ([180b73f](https://github.com/agilecustoms/release-gen/commit/180b73fd19545d63232e9da4efbd848866dda706))


## [5.0.13](https://github.com/agilecustoms/release-gen/compare/v5.0.12...v5.0.13) (2026-12-15)

### Miscellaneous

* update dependencies ([11a75bd](https://github.com/agilecustoms/release-gen/commit/11a75bd1fd9502cf039b00f1b0b6ef87a366d121))


## [5.0.12](https://github.com/agilecustoms/release-gen/compare/v5.0.11...v5.0.12) (2026-12-14)

### Documentation

* update conventionalcommits 10 blocker note: semantic-release 26 needs node26 runner ([5912ba8](https://github.com/agilecustoms/release-gen/commit/5912ba81c99efa66f4819b441f240db615a50f62))


## [5.0.11](https://github.com/agilecustoms/release-gen/compare/v5.0.10...v5.0.11) (2026-12-13)

### Miscellaneous

* dependencies updated within their version ranges ([923476e](https://github.com/agilecustoms/release-gen/commit/923476ec341be212d8d88b5d146f345a144e1411))


## [5.0.10](https://github.com/agilecustoms/release-gen/compare/v5.0.9...v5.0.10) (2026-12-13)

### Miscellaneous

* outputs ordered alphabetically in action.yml and README ([0e8430b](https://github.com/agilecustoms/release-gen/commit/0e8430b1540b44a28266880d40acb195d4c77873))


## [5.0.9](https://github.com/agilecustoms/release-gen/compare/v5.0.8...v5.0.9) (2026-12-03)

### Documentation

* AGENTS.md sections in rule 003 order [skip ci] ([aef912f](https://github.com/agilecustoms/release-gen/commit/aef912f4427907b92437ac0417f6d76545241b11))
* AGENTS.md with how changes reach users [skip ci] ([5356115](https://github.com/agilecustoms/release-gen/commit/5356115c768caf497a5e4d7b3a143a763fd1cd9b))

### Bug Fixes

* failed synthetic commit does not revert a real one, npm ci --omit=dev ([8fc00b4](https://github.com/agilecustoms/release-gen/commit/8fc00b4b20129cde519099c927b62c045ce7903d))


## [5.0.8](https://github.com/agilecustoms/release-gen/compare/v5.0.7...v5.0.8) (2026-11-27)

### Dependencies update

* ESLint max-len 120 ([3fbf7c2](https://github.com/agilecustoms/release-gen/commit/3fbf7c2ff98013d3247d142fa3d60856abdbfdab))
* ESLint preserve-caught-error, rethrown error keeps the caught one as cause ([2bcfce1](https://github.com/agilecustoms/release-gen/commit/2bcfce168ee86c18dd6c6768894379b7bca7bb49))

### Documentation

* wrap md lines at 120 chars [skip ci] ([3400b6a](https://github.com/agilecustoms/release-gen/commit/3400b6acda574b1ac0bc7fd46a369b04eccc528b))

### Miscellaneous

* action inputs keys in order description, required, default [skip ci] ([d6cf4cc](https://github.com/agilecustoms/release-gen/commit/d6cf4cc57ab8450291f9e50d021e0db717968ac7))


## [5.0.7](https://github.com/agilecustoms/release-gen/compare/v5.0.6...v5.0.7) (2026-11-26)

### Documentation

* README follows repo-standards rule 002 ([00e1e22](https://github.com/agilecustoms/release-gen/commit/00e1e22c927e35997ccb9ded690bc407ae53cbf5))


## [5.0.6](https://github.com/agilecustoms/release-gen/compare/v5.0.5...v5.0.6) (2026-11-19)

### Dependencies update

* .releaserc.json same as gha-release: build: releases a patch, 'Dependencies update' section ([7d1f9f7](https://github.com/agilecustoms/release-gen/commit/7d1f9f74a34803464eee910f77c0a112294994ca))


## [5.0.5](https://github.com/agilecustoms/release-gen/compare/v5.0.4...v5.0.5) (2026-11-19)

### Dependencies update

* lint runs type check (tsc --noEmit) after eslint ([44b6637](https://github.com/agilecustoms/release-gen/commit/44b6637f39bca2adda4b95a932ad6610492d1622))


## [5.0.4](https://github.com/agilecustoms/release-gen/compare/v5.0.3...v5.0.4) (2026-11-19)

### Dependencies update

* make targets lint, test-app, test-it, build, deps-*; pre-commit hook runs make lint ([4d3efbb](https://github.com/agilecustoms/release-gen/commit/4d3efbb6a7c6cac9494e235f9b542bab1106516c))


## [5.0.3](https://github.com/agilecustoms/release-gen/compare/v5.0.2...v5.0.3) (2026-11-15)

### Miscellaneous

* eslint 9 -> 10, eslint-plugin-import -> eslint-plugin-import-x (eslint-plugin-import doesn't support eslint 10) ([4f1fdb8](https://github.com/agilecustoms/release-gen/commit/4f1fdb85977fb4da3350f231ad0500ddcacf560a))


## [5.0.2](https://github.com/agilecustoms/release-gen/compare/v5.0.1...v5.0.2) (2026-11-15)

### Miscellaneous

* normalize package.json key order [skip ci] ([547b875](https://github.com/agilecustoms/release-gen/commit/547b8751bda0ca38d4ead8ab990e50020ad4ad15))
* update deps, @stylistic/eslint-plugin 5 -> 6 (list-style rule off: several short items per line are fine) ([ba14ca1](https://github.com/agilecustoms/release-gen/commit/ba14ca14d915670b816deb0219cb84ac589564c4))

### Dependencies update

* app2-test runs unit tests, app2-integration-tests runs integration tests, separate CI steps [skip ci] ([9874673](https://github.com/agilecustoms/release-gen/commit/9874673629c8482c13e17089bc774c666d7b59bb))
* git hooks in .githooks (core.hooksPath), drop x-install-git-hooks [skip ci] ([1ac6818](https://github.com/agilecustoms/release-gen/commit/1ac68180e47089f6b74c7b647115c67948ba9572))
* mark Makefile targets not called by CI [skip ci] ([299a897](https://github.com/agilecustoms/release-gen/commit/299a897b572fe5a22cb682aba001f1fde7159774))
* remove git-fetch-tags target [skip ci] ([382ef29](https://github.com/agilecustoms/release-gen/commit/382ef296d3e7a4fc0b8f7f01d858582f5db84d73))
* sort action inputs alphabetically [skip ci] ([e8384fc](https://github.com/agilecustoms/release-gen/commit/e8384fc454d782bb62e23ab1a62fc314ad93a201))


## [5.0.1](https://github.com/agilecustoms/release-gen/compare/v5.0.0...v5.0.1) (2026-10-12)

### Miscellaneous

* use make targets in build pipeline ([1ce3734](https://github.com/agilecustoms/release-gen/commit/1ce37342eaeb9252b29c5999171e2ed7bf0ef856))


## [5.0.0](https://github.com/agilecustoms/release-gen/compare/v4.2.17...v5.0.0) (2026-10-11)

### ⚠ BREAKING CHANGES

* outputs 'version' and 'tags' no longer include tag format (were 'v1.2.3', now '1.2.3').
Use 'git_tags' output where a git tag is needed (e.g. 'gh release create')

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

### Features

* version and tags outputs are bare semantic version, tag format applies only to git_tags ([cb00014](https://github.com/agilecustoms/release-gen/commit/cb000144a4ce67f8052fd06c5366393792a3e8b6))


## [4.2.17](https://github.com/agilecustoms/release-gen/compare/v4.2.16...v4.2.17) (2026-10-11)

### Miscellaneous

* Build job needs only read access, tests no longer use GITHUB_TOKEN ([9efc9bf](https://github.com/agilecustoms/release-gen/commit/9efc9bf572d542c6aeb1c7c93da75f7416cc4896))


## [4.2.16](https://github.com/agilecustoms/release-gen/compare/v4.2.15...v4.2.16) (2026-10-11)

### Miscellaneous

* run integration tests against local temporary git repos ([ee5c427](https://github.com/agilecustoms/release-gen/commit/ee5c42741843e47d4c810b7fff3c9a53c030f1cf))
* unify .gitignore sections [skip ci] ([7330d4a](https://github.com/agilecustoms/release-gen/commit/7330d4af90b384f8725120d5aebd5d8bcb9a6c8f))


## [4.2.15](https://github.com/agilecustoms/release-gen/compare/v4.2.14...v4.2.15) (2026-10-09)

### Miscellaneous

* update deps ([e462826](https://github.com/agilecustoms/release-gen/commit/e46282625f3dd8a729c5a6e246b2f4fbb5468f27))


## [4.2.14](https://github.com/agilecustoms/release-gen/compare/v4.2.13...v4.2.14) (2026-10-09)

### Miscellaneous

* update GitHub actions to latest versions ([d7d14a3](https://github.com/agilecustoms/release-gen/commit/d7d14a328a9160432b12f66118fdef41375d1cbd))


## [4.2.13](https://github.com/agilecustoms/release-gen/compare/v4.2.12...v4.2.13) (2026-06-24)

### Miscellaneous

* update deps and allowScripts ([e5d966c](https://github.com/agilecustoms/release-gen/commit/e5d966c4a5129eb074d109189f632e7b93c68b73))


## [4.2.12](https://github.com/agilecustoms/release-gen/compare/v4.2.11...v4.2.12) (2026-05-30)

### Bug Fixes

* branch match logic ([4332a0b](https://github.com/agilecustoms/release-gen/commit/4332a0b22f9a88f010c6c287b3b36b93187d789b))


## [4.2.11](https://github.com/agilecustoms/release-gen/compare/v4.2.10...v4.2.11) (2026-05-28)

### Miscellaneous

* update deps ([02ce971](https://github.com/agilecustoms/release-gen/commit/02ce9713dbceb408b0b0329f51ea64b995cc8b1d))


## [4.2.10](https://github.com/agilecustoms/release-gen/compare/v4.2.9...v4.2.10) (2026-05-14)

### Miscellaneous

* minor improvements ([471a5eb](https://github.com/agilecustoms/release-gen/commit/471a5ebe5432d15212f28a92f8686d6fa4ab41d0))
* update deps ([96b3eb4](https://github.com/agilecustoms/release-gen/commit/96b3eb475091398e93f11762ebf1113f5c7e9b84))


## [4.2.9](https://github.com/agilecustoms/release-gen/compare/v4.2.8...v4.2.9) (2026-05-04)

### Miscellaneous

* update deps, don't use husky for pre-commit hooks ([17e446d](https://github.com/agilecustoms/release-gen/commit/17e446d72a937fc93da2d5c0a0341a664a7f2840))


## [4.2.8](https://github.com/agilecustoms/release-gen/compare/v4.2.7...v4.2.8) (2026-04-20)

### Bug Fixes

* vulnerability ([37a7043](https://github.com/agilecustoms/release-gen/commit/37a70437c46eb05bc723ec64b4522ebc9dbdac7e))


## [4.2.7](https://github.com/agilecustoms/release-gen/compare/v4.2.6...v4.2.7) (2026-04-02)

### Miscellaneous

* update to TypeScript 6 ([bab633d](https://github.com/agilecustoms/release-gen/commit/bab633dd1e617a258249f1faf7f6351aaeedb364))


## [4.2.6](https://github.com/agilecustoms/release-gen/compare/v4.2.5...v4.2.6) (2026-03-17)

### Miscellaneous

* update deps ([9958ac5](https://github.com/agilecustoms/release-gen/commit/9958ac5b95e6db13123c44683eb646891ab8bd5e))


## [4.2.5](https://github.com/agilecustoms/release-gen/compare/v4.2.4...v4.2.5) (2026-03-15)

### Miscellaneous

* update deps ([00e9051](https://github.com/agilecustoms/release-gen/commit/00e9051c6fd9960ec12c4a27d88a135641719efe))


## [4.2.4](https://github.com/agilecustoms/release-gen/compare/v4.2.3...v4.2.4) (2026-02-01)

### Miscellaneous

* cleanup npm-extra-deps usages ([2a0c1da](https://github.com/agilecustoms/release-gen/commit/2a0c1dac722bf16e860d409ba82d8f525a2c1bfa))


## [4.2.3](https://github.com/agilecustoms/release-gen/compare/v4.2.2...v4.2.3) (2026-02-01)

### Miscellaneous

* get rid of npm-extra-deps ([a3fd4d9](https://github.com/agilecustoms/release-gen/commit/a3fd4d95a29ce98b4f6de87791dc4020d38d611d))


## [4.2.2](https://github.com/agilecustoms/release-gen/compare/v4.2.1...v4.2.2) (2026-02-01)

### Miscellaneous

* fix release date ([12ff3c9](https://github.com/agilecustoms/release-gen/commit/12ff3c9f31bc205642e4c427c4695e03b3423220))


## [4.2.1](https://github.com/agilecustoms/release-gen/compare/v4.2.0...v4.2.1) (2026-01-31)

### Bug Fixes

* error message in case wrong preset is passed ([88b1f5c](https://github.com/agilecustoms/release-gen/commit/88b1f5c26e5ea14f5eb109ae1d64d0a9d5897840))


## [4.2.0](https://github.com/agilecustoms/release-gen/compare/v4.1.0...v4.2.0) (2026-01-31)

### Features

* throw error if unsupported preset specified (empty is fine) ([226776e](https://github.com/agilecustoms/release-gen/commit/226776ea33975c2020a9c41ea5ef5fef905a55de))


## [4.1.0](https://github.com/agilecustoms/release-gen/compare/v4.0.1...v4.1.0) (2026-01-30)

### Features

* enforce conventionalcommits ([9317cd5](https://github.com/agilecustoms/release-gen/commit/9317cd584d32df08939b95879608efcc6f7698d2))


## [4.0.1](https://github.com/agilecustoms/release-gen/compare/v4.0.0...v4.0.1) (2026-01-30)

### Miscellaneous

* avoid drift after call npm install [skip ci] ([f48ec38](https://github.com/agilecustoms/release-gen/commit/f48ec38102611100c5ac45d5c5a7addf182a90a1))


## [4.0.0](https://github.com/agilecustoms/release-gen/compare/v3.4.0...v4.0.0) (2026-01-30)

### ⚠ BREAKING CHANGES

* eliminate npm_extra_deps. always use conventional commits

### Features

* eliminate npm_extra_deps. always use conventional commits ([c62cb76](https://github.com/agilecustoms/release-gen/commit/c62cb767367406137aed0c3e2610c9b9c75c38c1))
* update actions/core to version 3 ([8b3d708](https://github.com/agilecustoms/release-gen/commit/8b3d708cf7abe4d469a489f860a96b578f38ecca))


## [3.4.0](https://github.com/agilecustoms/release-gen/compare/v3.3.3...v3.4.0) (2026-01-30)

### Features

* cleaner logs ([fc7e566](https://github.com/agilecustoms/release-gen/commit/fc7e566c9f3e5d597e57e2913fe63e84d5a317ea))


## [3.3.3](https://github.com/agilecustoms/release-gen/compare/v3.3.2...v3.3.3) (2026-01-20)

### Dependencies update

* use actions/checkout@v6 (2) ([1446c4f](https://github.com/agilecustoms/release-gen/commit/1446c4fc97fb55a11c01083f9139209fc9494635))


## [3.3.2](https://github.com/agilecustoms/release-gen/compare/v3.3.1...v3.3.2) (2026-01-20)

### Dependencies update

* use actions/checkout@v6 ([ba6ff85](https://github.com/agilecustoms/release-gen/commit/ba6ff85bb85e6efe584a5dae66eeb1d1e815d0a7))


## [3.3.1](https://github.com/agilecustoms/release-gen/compare/v3.3.0...v3.3.1) (2026-01-19)

### Miscellaneous

* cleanup old code not needed any more bcz 'git push --dry-run' is now not used ([fda22c6](https://github.com/agilecustoms/release-gen/commit/fda22c69bf37d7f1890fd86b087d285af4215fe8))
* update deps ([d20db6b](https://github.com/agilecustoms/release-gen/commit/d20db6b50a18d5399e651d35adecefa4237eee2f))


## [3.3.0](https://github.com/agilecustoms/release-gen/compare/v3.2.4...v3.3.0) (2026-01-19)

### Features

* disable git push dry-run ([#29](https://github.com/agilecustoms/release-gen/issues/29)) ([20ae092](https://github.com/agilecustoms/release-gen/commit/20ae0922a4ac7ca9778f0a55782e0e05bc4dc8f5))


## [3.2.4](https://github.com/agilecustoms/release-gen/compare/v3.2.3...v3.2.4) (2026-01-19)

### Miscellaneous

* update deps ([7f7c3da](https://github.com/agilecustoms/release-gen/commit/7f7c3da8cd3cb371ae3da559290e2e1323b42d0b))

### Dependencies update

* use stable version of release action ([1208c53](https://github.com/agilecustoms/release-gen/commit/1208c531af6b1d8afd8e8233f181e6511bc8116d))


## [3.2.3](https://github.com/agilecustoms/release-gen/compare/v3.2.2...v3.2.3) (2026-01-13)

### Miscellaneous

* update deps ([0f2b8f3](https://github.com/agilecustoms/release-gen/commit/0f2b8f3676554f78ade2b0ccee89a72af5b14d2b))


## [3.2.2](https://github.com/agilecustoms/release-gen/compare/v3.2.1...v3.2.2) (2026-01-13)

### Miscellaneous

* update actions in build workflow ([bcbb4a4](https://github.com/agilecustoms/release-gen/commit/bcbb4a4f0486334d8ec1df10b6f1c7f195184a52))


## [3.2.1](https://github.com/agilecustoms/release-gen/compare/v3.2.0...v3.2.1) (2026-01-09)

### Miscellaneous

* update deps ([6328d99](https://github.com/agilecustoms/release-gen/commit/6328d99c97507d415eae714135a054ee34919fe6))


## [3.2.0](https://github.com/agilecustoms/release-gen/compare/v3.1.4...v3.2.0) (2025-12-31)

### Features

* use actions/core v2 ([db38018](https://github.com/agilecustoms/release-gen/commit/db3801817e262c48cbecaf5fc28371190157fdb8))


## [3.1.4](https://github.com/agilecustoms/release-gen/compare/v3.1.3...v3.1.4) (2025-11-09)

### Miscellaneous

* add release type build: ([63a2116](https://github.com/agilecustoms/release-gen/commit/63a21160cac80f0ae5674e4a44c621ee60e05691))

### Dependencies update

* **deps:** bump the all group with 3 updates ([5f2ab2e](https://github.com/agilecustoms/release-gen/commit/5f2ab2e1689b0b17546293bb04f018b30b75438c))


## [3.1.3](https://github.com/agilecustoms/release-gen/compare/v3.1.2...v3.1.3) (2025-11-04)

### Bug Fixes

* one more update of package-lock.json ([14c0c24](https://github.com/agilecustoms/release-gen/commit/14c0c2434217616f21d4614b5c04c7b4abd24655))

### Miscellaneous

* fix integration tests ([02465de](https://github.com/agilecustoms/release-gen/commit/02465dedde8ecfeb472aa204dab84e4e2a9796df))


## [3.1.2](https://github.com/agilecustoms/release-gen/compare/v3.1.1...v3.1.2) (2025-11-04)

### Bug Fixes

* update package-lock after upgrading to new node ([713b351](https://github.com/agilecustoms/release-gen/commit/713b351db0451ee1c2b9f32f2353fdb3e14dffb8))


## [3.1.1](https://github.com/agilecustoms/release-gen/compare/v3.1.0...v3.1.1) (2025-11-04)

### Miscellaneous

* use upload-artifact@v5 ([53ff064](https://github.com/agilecustoms/release-gen/commit/53ff064bd00d123476ef4331d373a66a2306b0eb))


## [3.1.0](https://github.com/agilecustoms/release-gen/compare/v3.0.4...v3.1.0) (2025-11-04)

### Features

* officially switch to Node 24 ([5e6ebff](https://github.com/agilecustoms/release-gen/commit/5e6ebff319488d9a30cc3fa93462df36c12ad408))


## [3.0.4](https://github.com/agilecustoms/release-gen/compare/v3.0.3...v3.0.4) (2025-11-04)

### Miscellaneous

* update deps ([bde50b2](https://github.com/agilecustoms/release-gen/commit/bde50b2c7b76c387472e1b89e972997803c3d7c7))


## [3.0.3](https://github.com/agilecustoms/release-gen/compare/v3.0.2...v3.0.3) (2025-09-27)

### Miscellaneous

* update deps, unify build workflow ([77537a2](https://github.com/agilecustoms/release-gen/commit/77537a2a4f4f95a9ad295379cb6f08a5f8119aa3))


## [3.0.2](https://github.com/agilecustoms/release-gen/compare/v3.0.1...v3.0.2) (2025-09-21)

### Miscellaneous

* minor update to re-test build ([a33e1a8](https://github.com/agilecustoms/release-gen/commit/a33e1a816abcf036c50ad1bdf9de0049b4027124))


## [3.0.1](https://github.com/agilecustoms/release-gen/compare/v3.0.0...v3.0.1) (2025-09-21)

### Bug Fixes

* downgrade engine back to 20 ([b44dfe1](https://github.com/agilecustoms/release-gen/commit/b44dfe1d2206a051d8f88c8c169f07e666f8c1a0))
* integration tests ([323a579](https://github.com/agilecustoms/release-gen/commit/323a5798542a3f3577cd26f1c53389beebc8a756))


## [3.0.0](https://github.com/agilecustoms/release-gen/compare/v2.13.4...v3.0.0) (2025-09-21)

### ⚠ BREAKING CHANGES

* use Node24

### Features

* use Node24 ([8e3794b](https://github.com/agilecustoms/release-gen/commit/8e3794b601b7221e007d0dc73001b3d1abe26884))

### Bug Fixes

* integration tests ([d6f1f03](https://github.com/agilecustoms/release-gen/commit/d6f1f0359fd50667bc400187df93bf5d6f6607bc))


## [2.13.4](https://github.com/agilecustoms/release-gen/compare/v2.13.3...v2.13.4) (2025-09-20)

### Bug Fixes

* fix compilation ([b138780](https://github.com/agilecustoms/release-gen/commit/b138780531f300fb26bf019669e6ac5af94b3329))

### Miscellaneous

* update deps, use latest GH actions ([c0eb17c](https://github.com/agilecustoms/release-gen/commit/c0eb17c57b7a57647a7445dd6df28fd87a265952))


## [2.13.3](https://github.com/agilecustoms/release-gen/compare/v2.13.2...v2.13.3) (2025-08-20)

### Miscellaneous

* Maintenance: build process, test stability ([#22](https://github.com/agilecustoms/release-gen/issues/22)) ([a533585](https://github.com/agilecustoms/release-gen/commit/a53358517bb76f9a1f8629971712ff6bb5892e32))
* update deps ([025363a](https://github.com/agilecustoms/release-gen/commit/025363a1ca55e7c10c2d5ef34ea54d3d4d53b60b))


## [2.13.2](https://github.com/agilecustoms/release-gen/compare/v2.13.1...v2.13.2) (2025-08-13)

### Miscellaneous

* minor test improvements ([5ed6138](https://github.com/agilecustoms/release-gen/commit/5ed6138df50c3e7140f07c04fc3124cef83ca8fe))


## [2.13.1](https://github.com/agilecustoms/release-gen/compare/v2.13.0...v2.13.1) (2025-08-13)

### Bug Fixes

* 'floating-tags: false' for 'semantic-release' and 'version-bump' ([fbbf614](https://github.com/agilecustoms/release-gen/commit/fbbf614d85567da825e86fc12cbd5f83abc04bb3))


## [2.13.0](https://github.com/agilecustoms/release-gen/compare/v2.12.0...v2.13.0) (2025-08-13)

### Features

* add support for explicit version including floating tags and release channel ([4173a67](https://github.com/agilecustoms/release-gen/commit/4173a6740775471743fd11eae4478ec03a8af690))


## [2.12.0](https://github.com/agilecustoms/release-gen/compare/v2.11.3...v2.12.0) (2025-08-13)

### Features

* channel support ${name} placeholder ([71a3003](https://github.com/agilecustoms/release-gen/commit/71a3003368cef873511b7d489ab030b58f2f1179))


## [2.11.3](https://github.com/agilecustoms/release-gen/compare/v2.11.2...v2.11.3) (2025-08-11)

### Bug Fixes

* concise and clear error messages ([9118b8e](https://github.com/agilecustoms/release-gen/commit/9118b8eb43e0ce8a2faf9dd960fe297ee06c6743))


## [2.11.2](https://github.com/agilecustoms/release-gen/compare/v2.11.1...v2.11.2) (2025-08-11)

### Bug Fixes

* simplify errors even more ([d331631](https://github.com/agilecustoms/release-gen/commit/d3316311d483b9d5795d1fbe2c2fb7dee8155bbf))


## [2.11.1](https://github.com/agilecustoms/release-gen/compare/v2.11.0...v2.11.1) (2025-08-11)

### Bug Fixes

* remove log duplicates ([1e15201](https://github.com/agilecustoms/release-gen/commit/1e152018cfee4c6297739132f450d02a2ade6398))


## [2.11.0](https://github.com/agilecustoms/release-gen/compare/v2.10.0...v2.11.0) (2025-08-10)

### Features

* print original error details ([4a5bb88](https://github.com/agilecustoms/release-gen/commit/4a5bb881025f9dd580ae789b48a0a8f2cc735d34))


## [2.10.0](https://github.com/agilecustoms/release-gen/compare/v2.9.0...v2.10.0) (2025-08-10)

### Features

* gracefully handle error EGITNOPERMISSION ([3eb158a](https://github.com/agilecustoms/release-gen/commit/3eb158a77299dad2a3a9b27f093c1745261d87b8))


## [2.9.0](https://github.com/agilecustoms/release-gen/compare/v2.8.0...v2.9.0) (2025-08-06)

### Features

* version-bump takes 2 options: default-minor and default-patch ([#21](https://github.com/agilecustoms/release-gen/issues/21)) ([4feb447](https://github.com/agilecustoms/release-gen/commit/4feb4470694b74b3f2d71169982a38d833a4c724))


## [2.7.1](https://github.com/agilecustoms/release-gen/compare/v2.7.0...v2.7.1) (2025-08-03)

### Miscellaneous

* fix input description ([4823e76](https://github.com/agilecustoms/release-gen/commit/4823e7654dce7c4be6564f2d4df26368616c7823))


## [2.7.0](https://github.com/agilecustoms/release-gen/compare/v2.6.0...v2.7.0) (2025-08-03)

### Features

* output notes_tmp_file ([b65a340](https://github.com/agilecustoms/release-gen/commit/b65a340c22e5f8a66dfba3b9b8ee5b07bab6769c))


## [2.6.0](https://github.com/agilecustoms/release-gen/compare/v2.5.1...v2.6.0) (2025-08-03)

### Features

* default_minor version bump ([#20](https://github.com/agilecustoms/release-gen/issues/20)) ([586bf8a](https://github.com/agilecustoms/release-gen/commit/586bf8ac8e5d47f715a9b4a30e4c210984130053))

### Bug Fixes

* release workflow ([046ecf4](https://github.com/agilecustoms/release-gen/commit/046ecf48339fa6c01139929008b3eb8231111e12))


## [2.5.1](https://github.com/agilecustoms/release-gen/compare/v2.5.0...v2.5.1) (2025-08-03)

### Bug Fixes

* refactor all tests to be async ([cd5ddff](https://github.com/agilecustoms/release-gen/commit/cd5ddff9eea6bd485e121c14559acd7a47c57302))


# [2.5.0](https://github.com/agilecustoms/release-gen/compare/v2.4.2...v2.5.0) (2025-08-02)

### Features

* output.channel is always defined ([#19](https://github.com/agilecustoms/release-gen/issues/19)) ([735fb3e](https://github.com/agilecustoms/release-gen/commit/735fb3e1383e4cd125dbdaa53fe61e43747ecb8a))


## [2.4.2](https://github.com/agilecustoms/release-gen/compare/v2.4.1...v2.4.2) (2025-08-02)

### Bug Fixes

* Simplify Tests ([#18](https://github.com/agilecustoms/release-gen/issues/18)) ([cdd595f](https://github.com/agilecustoms/release-gen/commit/cdd595f6ba6fb55bc2034ca17594b9e7d75396df))


## [2.4.1](https://github.com/agilecustoms/release-gen/compare/v2.4.0...v2.4.1) (2025-08-02)

### Bug Fixes

* refactor/improve tests ([#17](https://github.com/agilecustoms/release-gen/issues/17)) ([e648bac](https://github.com/agilecustoms/release-gen/commit/e648bacdb10f8098f0ce32ff4eadef19da6e495f))


# [2.4.0](https://github.com/agilecustoms/release-gen/compare/v2.3.1...v2.4.0) (2025-08-01)

### Features

* Tags and release channel ([#16](https://github.com/agilecustoms/release-gen/issues/16)) ([69f522c](https://github.com/agilecustoms/release-gen/commit/69f522c53aea81d6160333d9989d91e10ff25213))


## [2.3.1](https://github.com/agilecustoms/release-gen/compare/v2.3.0...v2.3.1) (2025-07-30)

### Bug Fixes

* fix test after manipulation with prerelease and maintenance release branches ([f51e527](https://github.com/agilecustoms/release-gen/commit/f51e52729dd217cc4bab00e41feb2b9b9f97cf09))


# [2.3.0](https://github.com/agilecustoms/release-gen/compare/v2.2.2...v2.3.0) (2025-07-30)

### Features

* output git_tags ([d22f8d9](https://github.com/agilecustoms/release-gen/commit/d22f8d94a97190e0b21942249519f2fa9faa0177))


## [2.2.2](https://github.com/agilecustoms/release-gen/compare/v2.2.1...v2.2.2) (2025-07-30)

### Bug Fixes

* refactor tests and split into multiple files for quicker execution ([4efc27a](https://github.com/agilecustoms/release-gen/commit/4efc27a23045de73b794f568d9a8d3e74bf35ef9))


## [2.2.1](https://github.com/agilecustoms/release-gen/compare/v2.2.0...v2.2.1) (2025-07-29)

### Bug Fixes

* fix test bcz prerelease has bumped ([7617339](https://github.com/agilecustoms/release-gen/commit/7617339314e96f87ffe93d1f1211d6f2820e8174))


# [2.2.0](https://github.com/agilecustoms/release-gen/compare/v2.1.0...v2.2.0) (2025-07-29)

### Features

* add prerelease output ([83d53e2](https://github.com/agilecustoms/release-gen/commit/83d53e2c46d92b7e0fe31a1856d4e52bb35ca407))


# [2.1.0](https://github.com/agilecustoms/release-gen/compare/v2.0.1...v2.1.0) (2025-07-28)

### Features

* add new outputs, rename 'next_version' -> 'git_tag' ([ce8af45](https://github.com/agilecustoms/release-gen/commit/ce8af456b4288519fb91879eca105687628021c5))


## [2.0.1](https://github.com/agilecustoms/release-gen/compare/v2.0.0...v2.0.1) (2025-07-28)

### Bug Fixes

* add tests describing 'maintenance' release ([a0dcddc](https://github.com/agilecustoms/release-gen/commit/a0dcddcd40ec857d82263dc9a4ff7834218c108e))
* make tests async, add timeouts ([fef44f0](https://github.com/agilecustoms/release-gen/commit/fef44f0e498e61edb0a775acac12b509163aa967))


# [2.0.0](https://github.com/agilecustoms/release-gen/compare/v1.1.1...v2.0.0) (2025-07-27)

### Bug Fixes

* minor doc fix ([fd7a345](https://github.com/agilecustoms/release-gen/commit/fd7a345658362b1f9342171b7c14c1f5d27ea6cd))


### BREAKING CHANGES

* release version 2 to test support of 1.x.x


## [1.1.1](https://github.com/agilecustoms/release-gen/compare/v1.1.0...v1.1.1) (2025-07-27)

### Bug Fixes

* get ready to support branch ([11fbb05](https://github.com/agilecustoms/release-gen/commit/11fbb05cc03920cbcd174e49f2af7c5c4783b2e9))


# [1.1.0](https://github.com/agilecustoms/release-gen/compare/v1.0.0...v1.1.0) (2025-07-27)

### Features

* simple change to release v1.1.0 ([40238ea](https://github.com/agilecustoms/release-gen/commit/40238ea4d3e24574d19e09e2049e1521040baba9))


# [1.0.0](https://github.com/agilecustoms/release-gen/compare/v0.12.0...v1.0.0) (2025-07-27)

### Bug Fixes

* rename build-and-release in just release ([ea946ed](https://github.com/agilecustoms/release-gen/commit/ea946ed10504e03e42a4a70af325e9e50e036b83))


### BREAKING CHANGES

* release v1.0.0


# [0.12.0](https://github.com/agilecustoms/release-gen/compare/v0.11.4...v0.12.0) (2025-07-27)

### Features

* update deps ([418b00c](https://github.com/agilecustoms/release-gen/commit/418b00cae12bdd42d085c880b484d32c043a2bad))


## [0.11.4](https://github.com/agilecustoms/release-gen/compare/v0.11.3...v0.11.4) (2025-07-26)

### Bug Fixes

* rename agilecustoms/publish to agilecustoms/release ([537f45a](https://github.com/agilecustoms/release-gen/commit/537f45a0db2d578b64332f49fb2330ffa2065834))


## [0.11.3](https://github.com/agilecustoms/release-gen/compare/v0.11.2...v0.11.3) (2025-07-25)

### Bug Fixes

* use new release action version to update 'version' field in package.json ([abe5ad7](https://github.com/agilecustoms/release-gen/commit/abe5ad7312f2a6cfb26e80ceaf23d3d928f24f8d))


## [0.11.2](https://github.com/agilecustoms/release-gen/compare/v0.11.1...v0.11.2) (2025-07-25)

### Bug Fixes

* reshuffle fields in package.json ([0927481](https://github.com/agilecustoms/release-gen/commit/0927481a29794dc55325ba01d8342dd0f47a9af3))


## [0.11.1](https://github.com/agilecustoms/release-gen/compare/v0.11.0...v0.11.1) (2025-07-25)

### Bug Fixes

* update documentation ([64fb091](https://github.com/agilecustoms/release-gen/commit/64fb0915f0795d45abf07b238d06b8a4c75a197f))


# [0.11.0](https://github.com/agilecustoms/release-gen/compare/v0.10.3...v0.11.0) (2025-07-25)

### Bug Fixes

* split one big test in two ([cc23c96](https://github.com/agilecustoms/release-gen/commit/cc23c96704b584ed6fb8fafc2290c01a73f0c4b9))
* test timeout ([8611f7a](https://github.com/agilecustoms/release-gen/commit/8611f7a458fafddd0d22913451379e6f5d038b4a))
* test timeout2 ([3a2ff04](https://github.com/agilecustoms/release-gen/commit/3a2ff043caa7e5f037484a97f293b9face086cec))
* tests ([2bf1ff9](https://github.com/agilecustoms/release-gen/commit/2bf1ff97c6c970a98913197ab2558fcb91ed3be8))


### Features

* handle errors gracefully ([e103be6](https://github.com/agilecustoms/release-gen/commit/e103be658b248902d53042c91b6d62a66c212dd9))


## [0.10.3](https://github.com/agilecustoms/release-gen/compare/v0.10.2...v0.10.3) (2025-07-23)

### Bug Fixes

* update tests ([d7a525d](https://github.com/agilecustoms/release-gen/commit/d7a525d52f95747a5fc892acbd46a1f3d4cd09d2))


## [0.10.2](https://github.com/agilecustoms/release-gen/compare/v0.10.1...v0.10.2) (2025-07-19)

### Bug Fixes

* remove experimental parameter ([9606a54](https://github.com/agilecustoms/release-gen/commit/9606a541cfe6455a07f4657e1de81e2a5ece1ded))


## [0.10.1](https://github.com/agilecustoms/release-gen/compare/v0.10.0...v0.10.1) (2025-07-19)

### Bug Fixes

* try do not print summary ([7e588e4](https://github.com/agilecustoms/release-gen/commit/7e588e40d595a6cb0656fcdff9d363b79935c395))


# [0.10.0](https://github.com/agilecustoms/release-gen/compare/v0.9.2...v0.10.0) (2025-07-18)

### Features

* allow to take tagFormat from config file ([#9](https://github.com/agilecustoms/release-gen/issues/9)) ([6001e1f](https://github.com/agilecustoms/release-gen/commit/6001e1ff58c74f98b1bba416d63743b80eec8899))


## [0.9.2](https://github.com/agilecustoms/release-gen/compare/v0.9.1...v0.9.2) (2025-07-16)

### Bug Fixes

* pre-commit behavior ([8848eec](https://github.com/agilecustoms/release-gen/commit/8848eec0f4b8e31c6cdfdd6ba511db85721ac07e))


## [0.9.1](https://github.com/agilecustoms/release-gen/compare/v0.9.0...v0.9.1) (2025-07-16)

### Bug Fixes

* do not run husky on CI ([c3999be](https://github.com/agilecustoms/release-gen/commit/c3999be8e3de442004be3f55521ee82d02120069))
* do not run husky on CI ([ede9104](https://github.com/agilecustoms/release-gen/commit/ede910477c0007239db21324451f109d21e2a7c1))
* pre-commit hooks ([f096d7c](https://github.com/agilecustoms/release-gen/commit/f096d7cb19c7377a42c40d35d1a0bf6528d79af5))


# [0.9.0](https://github.com/agilecustoms/release-gen/compare/v0.8.4...v0.9.0) (2025-07-15)

### Features

* allow to specify plugins as input ([64045e3](https://github.com/agilecustoms/release-gen/commit/64045e3f083784f4dfb5c6e5b3da0ddc0bb57cff))


## [0.8.4](https://github.com/agilecustoms/release-gen/compare/v0.8.3...v0.8.4) (2025-07-15)

### Bug Fixes

* test custom rules ([23c33b1](https://github.com/agilecustoms/release-gen/commit/23c33b1817443897bd0daf30c64fed18d12d2484))


## [0.8.3](https://github.com/agilecustoms/release-gen/compare/v0.8.2...v0.8.3) (2025-07-14)

### Bug Fixes

* remove extra lines from .releaserc.json ([d34f840](https://github.com/agilecustoms/release-gen/commit/d34f84095ceace30780b9af7c443f5c0c2b7eeca))


## [0.8.2](https://github.com/agilecustoms/release-gen/compare/v0.8.1...v0.8.2) (2025-07-14)

### Bug Fixes

* add new file ([a4617b2](https://github.com/agilecustoms/release-gen/commit/a4617b2792d250d1c00ec3a9ce3440a6150677ee))
* bump test coverage ([3463d76](https://github.com/agilecustoms/release-gen/commit/3463d76c508b794f4ece5138c290f62894239ce8))


## [0.8.1](https://github.com/agilecustoms/release-gen/compare/v0.8.0...v0.8.1) (2025-07-13)

### Bug Fixes

* remove extra code ([633bc0e](https://github.com/agilecustoms/release-gen/commit/633bc0efac152d8378c89a6dbf1e18fb8e1c5b0e))


# [0.8.0](https://github.com/agilecustoms/release-gen/compare/v0.7.14...v0.8.0) (2025-07-13)

### Features

* support 'npm-extra-deps' ([a70ca86](https://github.com/agilecustoms/release-gen/commit/a70ca86d663b75e19222705623be2cf686da3e3c))


## [0.7.14](https://github.com/agilecustoms/release-gen/compare/v0.7.13...v0.7.14) (2025-07-11)

### Bug Fixes

* test ([6136145](https://github.com/agilecustoms/release-gen/commit/6136145628eac98ad52cc88075c10a5293351da3))


## [0.7.13](https://github.com/agilecustoms/release-gen/compare/v0.7.12...v0.7.13) (2025-07-11)

### Bug Fixes

* remove permissions ([9155929](https://github.com/agilecustoms/release-gen/commit/915592963b755dcfe4244a2236b6358c9fef502a))
* restore write permissions ([879183d](https://github.com/agilecustoms/release-gen/commit/879183d81db291afa1520191cd0b64a51f88b54f))
* try read permission ([a2b947b](https://github.com/agilecustoms/release-gen/commit/a2b947ba76dec15073d8074e44f00d3ef55f2dc3))


## [0.7.12](https://github.com/agilecustoms/release-gen/compare/v0.7.11...v0.7.12) (2025-07-11)

### Bug Fixes

* remove secrets ([b8f2a83](https://github.com/agilecustoms/release-gen/commit/b8f2a8339a3c91bb6887d0345841f5b17b4df9ac))


## [0.7.11](https://github.com/agilecustoms/release-gen/compare/v0.7.10...v0.7.11) (2025-07-11)

### Bug Fixes

* use newer url format for authorization ([2ba6f54](https://github.com/agilecustoms/release-gen/commit/2ba6f540916e19f0d47080bedb316d5813ca1805))


## [0.7.10](https://github.com/agilecustoms/release-gen/compare/v0.7.9...v0.7.10) (2025-07-11)

### Bug Fixes

* simplify int test ([292f6e7](https://github.com/agilecustoms/release-gen/commit/292f6e707d7dd24dad3e490674b4843108b58ff0))


## [0.7.9](https://github.com/agilecustoms/release-gen/compare/v0.7.8...v0.7.9) (2025-07-11)

### Bug Fixes

* manually index.js ([220dec2](https://github.com/agilecustoms/release-gen/commit/220dec29e3e79505aa8c3a15fece1f7597a65667))
* start code cleanup ([539771a](https://github.com/agilecustoms/release-gen/commit/539771a049fc247fb6fb5bf983979bfd4b5106fb))


## [0.7.8](https://github.com/agilecustoms/release-gen/compare/v0.7.7...v0.7.8) (2025-07-11)

### Bug Fixes

* remove unnecessary ex handling - now it will be tested by integration tests ([5b265d3](https://github.com/agilecustoms/release-gen/commit/5b265d30a8f4e8cc3a2e3db6ad561126eb8a28ae))
* use sparse checkout ([60aca49](https://github.com/agilecustoms/release-gen/commit/60aca49e3e2306bcb0810b2864120865bcf94502))


## [0.7.7](https://github.com/agilecustoms/release-gen/compare/v0.7.6...v0.7.7) (2025-07-10)

### Bug Fixes

* pass config in semantic release ([f15dcb5](https://github.com/agilecustoms/release-gen/commit/f15dcb5445ae4ada1163982e3c3f59d2fe6f39c7))


## [0.7.6](https://github.com/agilecustoms/release-gen/compare/v0.7.5...v0.7.6) (2025-07-10)

### Bug Fixes

* log cwd ([771a248](https://github.com/agilecustoms/release-gen/commit/771a2480c7bb773768918459cd67a6932b454756))
* manually commit dist/ files ([f09ce8e](https://github.com/agilecustoms/release-gen/commit/f09ce8ef97fce37f5d2a5de83e8f6ddeed17876b))
* plugins lowercase, add cwd ([23f764a](https://github.com/agilecustoms/release-gen/commit/23f764a91fb8868536521ee75202d33790975fe5))
* rollback config usage ([f1d5150](https://github.com/agilecustoms/release-gen/commit/f1d5150f984c3794b10f2a26764b67a52f6df40e))
* test ([06053f7](https://github.com/agilecustoms/release-gen/commit/06053f7371bedc698d5108088abea5fda044f5d7))


## [0.7.5](https://github.com/agilecustoms/release-gen/compare/v0.7.4...v0.7.5) (2025-07-10)

### Bug Fixes

* log packageJsonDir ([ab20fda](https://github.com/agilecustoms/release-gen/commit/ab20fda76c2a320e60c6792c61240cda23334649))


## [0.7.4](https://github.com/agilecustoms/release-gen/compare/v0.7.3...v0.7.4) (2025-07-08)

### Bug Fixes

* test fix release ([843807e](https://github.com/agilecustoms/release-gen/commit/843807e6b487692643685a617633106a465673b6))


## [0.7.3](https://github.com/agilecustoms/release-gen/compare/v0.7.2...v0.7.3) (2025-07-08)


### Bug Fixes

* 2 newlines to separate releases ([daeede9](https://github.com/agilecustoms/release-gen/commit/daeede93c374ceab6a7bbaf193b21a8edaec36c0))

## [0.7.2](https://github.com/agilecustoms/release-gen/compare/v0.7.1...v0.7.2) (2025-07-08)


### Bug Fixes

* add trimming for better changelog layout ([54950d5](https://github.com/agilecustoms/release-gen/commit/54950d5e430497270469b66dc6c088c22f897803))

## [0.7.1](https://github.com/agilecustoms/release-gen/compare/v0.7.0...v0.7.1) (2025-07-08)


### Bug Fixes

* trim extra newlines at the end ([af36fc9](https://github.com/agilecustoms/release-gen/commit/af36fc942eb0e1fe81fe2afb851bef2626f36f5b))





# [0.7.0](https://github.com/agilecustoms/release-gen/compare/v0.6.2...v0.7.0) (2025-07-08)


### Features

* release next minor version ([e678c6e](https://github.com/agilecustoms/release-gen/commit/e678c6e39d4cd3d01b69570a543aa02dd01348cd))





## [0.6.2](https://github.com/agilecustoms/release-gen/compare/v0.6.1...v0.6.2) (2025-07-08)


### Performance Improvements

* avoid .trim() operation ([740947d](https://github.com/agilecustoms/release-gen/commit/740947d829ce0d28737857c5c1c43d0561e53d2e))
* write file effectively, avoid string concatenation ([644b1eb](https://github.com/agilecustoms/release-gen/commit/644b1ebe2be5ba533e7553cd54aa0e997fbd24c1))





## [0.6.1](https://github.com/agilecustoms/release-gen/compare/v0.6.0...v0.6.1) (2025-07-07)


### Bug Fixes

* first changeset detection ([ed1fd5d](https://github.com/agilecustoms/release-gen/commit/ed1fd5d441c74b6836ac779ba83649e594046554))
* recognize minor and patch release starts ([4825c04](https://github.com/agilecustoms/release-gen/commit/4825c04e59cc38b00023130b4f4d85ef806eb686))



## [0.6.1](https://github.com/agilecustoms/release-gen/compare/v0.6.0...v0.6.1) (2025-07-06)


### Bug Fixes

* recognize minor and patch release starts ([4825c04](https://github.com/agilecustoms/release-gen/commit/4825c04e59cc38b00023130b4f4d85ef806eb686))



## [0.5.1](https://github.com/agilecustoms/release-gen/compare/v0.5.0...v0.5.1) (2025-07-06)


### Bug Fixes

* changelog title usage ([2ea0199](https://github.com/agilecustoms/release-gen/commit/2ea01990e2836fccd0840f3c0106afe9dc882bd9))



initial version