/**
 * Global setup for Playwright tests.
 * This file runs before all tests to set up authentication state.
 */

import { test as setup, expect } from "@playwright/test";
import { TEST_USERS } from "./fixtures/auth.fixtures";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const authDir = path.join(__dirname, ".auth");

// Ensure auth directory exists
if (!fs.existsSync(authDir)) {
  fs.mkdirSync(authDir, { recursive: true });
}

// Setup admin user authentication state
setup("authenticate as admin", async ({ page }) => {
  // Go to login page
  await page.goto("/auth");
  await page.waitForLoadState("networkidle");

  // Wait for the login form to be visible (auth page shows spinner while checking auth state)
  // Use the specific id="identifier" input from the login form
  await page.waitForSelector('input#identifier, input[type="text"]', {
    state: "visible",
    timeout: 20000,
  });

  // Fill in credentials
  const usernameInput = page.locator('input#identifier').first();
  await usernameInput.fill(TEST_USERS.admin.username);

  const passwordInput = page.locator('input[type="password"]').first();
  await passwordInput.fill(TEST_USERS.admin.password);

  // Click login button
  await page.getByRole("button", { name: /sign in|login|submit/i }).click();

  // Wait for network to settle
  await page.waitForLoadState("networkidle");

  // Wait for successful login - check for redirect to admin/dashboard/staff
  await expect(page).toHaveURL(/\/(admin|dashboard|staff)/, { timeout: 30000 });

  // Save auth state
  await page.context().storageState({ path: path.join(authDir, "user.json") });
  await page.context().storageState({ path: path.join(authDir, "admin.json") });
});

// Create a placeholder for unauthenticated state
setup("create unauthenticated state", async ({ page }) => {
  // Clear any existing auth
  await page.context().clearCookies();

  // Save empty state
  await page.context().storageState({
    path: path.join(authDir, "unauthenticated.json"),
  });
});
