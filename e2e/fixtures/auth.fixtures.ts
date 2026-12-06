/**
 * Authentication fixtures for E2E tests.
 * Provides custom test fixtures with authenticated users.
 */

import { test as base, expect, Page } from "@playwright/test";

// Test user credentials
export const TEST_USERS = {
  admin: {
    username: "admin",
    password: "admin123",
    role: "super_admin",
  },
  staff: {
    // Seeded by `python manage.py seed_e2e_users` (see e2e/README.md)
    username: process.env.E2E_STAFF_USERNAME ?? "e2e_staff",
    password: process.env.E2E_STAFF_PASSWORD ?? "staff123",
    role: "school_staff",
  },
} as const;

// Extended test with auth fixtures
export const test = base.extend<{
  adminPage: Page;
  staffPage: Page;
}>({
  // Admin authenticated page
  adminPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: "e2e/.auth/admin.json",
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  // Staff authenticated page
  staffPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: "e2e/.auth/staff.json",
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

// Re-export expect for convenience
export { expect };

/**
 * Helper function to login programmatically
 */
export async function loginUser(
  page: Page,
  username: string,
  password: string
): Promise<void> {
  await page.goto("/auth");

  // Fill login form
  await page.getByLabel(/username|email/i).fill(username);
  await page.getByLabel(/password/i).fill(password);

  // Click login button
  await page.getByRole("button", { name: /sign in|login/i }).click();

  // Wait for navigation to dashboard
  await page.waitForURL(/\/(admin|dashboard)/, { timeout: 10000 });
}

/**
 * Helper function to logout
 */
export async function logoutUser(page: Page): Promise<void> {
  // Click user menu or logout button
  const logoutButton = page.getByRole("button", { name: /logout|sign out/i });
  if (await logoutButton.isVisible()) {
    await logoutButton.click();
  } else {
    // Try to find it in a dropdown menu
    const userMenu = page.getByRole("button", { name: /menu|profile|user/i });
    if (await userMenu.isVisible()) {
      await userMenu.click();
      await page.getByRole("menuitem", { name: /logout|sign out/i }).click();
    }
  }

  // Wait for navigation to login page
  await page.waitForURL(/\/(auth|login)/, { timeout: 10000 });
}
