/**
 * Playwright E2E Test Configuration
 * See https://playwright.dev/docs/test-configuration
 */

import { defineConfig, devices } from "@playwright/test";

// Base URLs
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";
const API_URL = process.env.API_URL ?? "http://localhost:8000";

export default defineConfig({
  // Test directory
  testDir: "./e2e",

  // Run tests in files in parallel
  fullyParallel: true,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // Opt out of parallel tests on CI due to resource constraints
  workers: process.env.CI ? 1 : undefined,

  // Reporter to use
  reporter: [
    ["html", { open: "never" }],
    ["list"],
  ],

  // Shared settings for all tests
  use: {
    // Base URL to use in actions like `await page.goto('/')`
    baseURL: FRONTEND_URL,

    // Collect trace when retrying the failed test
    trace: "on-first-retry",

    // Screenshot on failure
    screenshot: "only-on-failure",

    // Video on failure
    video: "on-first-retry",

    // Viewport
    viewport: { width: 1280, height: 720 },

    // Timeout for each action
    actionTimeout: 10000,
  },

  // Configure projects for major browsers
  projects: [
    // Setup project - runs before all tests to get auth state
    {
      name: "setup",
      testMatch: /global-setup\.ts/,
      // The staff login lives in the same file but has its own project below,
      // so a missing staff test account never blocks the admin/user projects.
      grepInvert: /@staff-setup/,
    },
    {
      name: "setup-staff",
      testMatch: /global-setup\.ts/,
      grep: /@staff-setup/,
    },
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Use prepared auth state
        storageState: "e2e/.auth/user.json",
      },
      dependencies: ["setup"],
      // noauth tests run in chromium-no-auth, staff tests in the staff project
      testIgnore: [/.*\.noauth\.spec\.ts/, /.*\.staff\.spec\.ts/],
    },
    // Tests that run as the seeded staff (teacher) user: `*.staff.spec.ts`.
    // Needs the e2e-school users: see e2e/README.md (python manage.py seed_e2e_users).
    {
      name: "staff",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/staff.json",
      },
      dependencies: ["setup-staff"],
      testMatch: /.*\.staff\.spec\.ts/,
    },
    // Tests that don't require authentication
    {
      name: "chromium-no-auth",
      use: { ...devices["Desktop Chrome"] },
      testMatch: /.*\.noauth\.spec\.ts/,
    },
  ],

  // Global timeout
  timeout: 30000,

  // Expect timeout
  expect: {
    timeout: 5000,
  },

  // Output folder for test artifacts
  outputDir: "e2e/test-results",

  // Run your local dev server before starting the tests
  // Comment out if running against existing servers
  webServer: [
    // Backend API server (Django)
    {
      command: "cd ../kaksha-api && pipenv run python manage.py runserver",
      url: `${API_URL}/admin/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120000,
      stdout: "pipe",
      stderr: "pipe",
    },
    // Frontend dev server (Vite)
    {
      command: "npm run dev",
      url: FRONTEND_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
  ],
});

// Export URLs for use in tests
export { FRONTEND_URL, API_URL };
