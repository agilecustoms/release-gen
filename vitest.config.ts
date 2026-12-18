import { coverageConfigDefaults, defineConfig } from 'vitest/config'

// CI job summary per test kind: one vitest run per project, the default title is the same for both
const project = process.argv[process.argv.indexOf('--project') + 1] ?? ''
const title = project.charAt(0).toUpperCase() + project.slice(1) + ' tests'
const reporters = process.env.GITHUB_ACTIONS === 'true' ? ['default', ['github-actions', { jobSummary: { title } }]] : undefined

export default defineConfig({
  test: {
    reporters,
    testTimeout: 120_000, // 2 min
    hookTimeout: 120_000, // beforeAll, afterAll, beforeEach, afterEach
    coverage: {
      exclude: [
        'src/service/GitClient.ts',
        'src/index.ts',
        'src/model.ts',
        ...coverageConfigDefaults.exclude
      ],
      reporter: ['text'], // other: 'html', 'clover', 'json'
      thresholds: {
        lines: 86,
        branches: 90,
      }
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/config/**/*.test.ts', 'test/service/**/*.test.ts', 'test/release/**/*.test.ts'],
        }
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['test/integration/**/*.test.ts'],
          globalSetup: ['test/integration/globalSetup.ts'],
        }
      }
    ]
  }
})
