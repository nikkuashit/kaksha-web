/**
 * Feature E2E suite (separate from ./e2e). Runs against an already running,
 * already seeded stack: web http://localhost:5273, API http://localhost:8100.
 *
 *   cd kaksha-web && npx playwright test -c e2e-features/playwright.config.ts
 */
import { defineConfig, devices } from '@playwright/test'

const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5273'

export default defineConfig({
  testDir: '.',
  testMatch: /\d\d-[\w-]+\.spec\.ts$/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: false,
  // CI is slower and must never hang: tighter per-test and whole-run limits (the artifacts are still uploaded).
  timeout: process.env.CI ? 60_000 : 120_000,
  globalTimeout: process.env.CI ? 25 * 60_000 : 0,
  // The checkbox audit (16) clicks hundreds of controls; run it on demand (`run.sh 16`, or E2E_INCLUDE_AUDIT=1 in CI).
  testIgnore: process.env.CI && !process.env.E2E_INCLUDE_AUDIT ? /16-checkboxes\.spec\.ts$/ : undefined,
  expect: { timeout: 15_000 },
  outputDir: '/tmp/kaksha-e2e/test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: '/tmp/kaksha-e2e/report', open: 'never' }],
    ['json', { outputFile: '/tmp/kaksha-e2e/results.json' }],
  ],
  use: {
    baseURL: FRONTEND_URL,
    viewport: { width: 1440, height: 900 },
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    acceptDownloads: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
})
