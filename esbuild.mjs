// Bundles the action with its dependencies into one dist/index.js: nothing is installed when the action runs
import { build } from 'esbuild'

const outfile = process.argv[2] ?? 'dist/index.js'

await build({
  entryPoints: ['src/index.ts'],
  outfile,
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  // bundled CommonJS dependencies (semver, micromatch, @actions/core) require Node built-ins
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  minify: true,
  keepNames: true, // function and class names stay in stack traces
  legalComments: 'none',
  logLevel: 'warning'
})
