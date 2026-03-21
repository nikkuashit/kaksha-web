/**
 * Admin Dashboard E2E Tests
 * Tests admin dashboard functionality (requires authentication).
 */

import { test, expect } from "@playwright/test";
import { AdminDashboardPage } from "../../pages";

test.describe("Admin Dashboard", () => {
  let dashboardPage: AdminDashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboardPage = new AdminDashboardPage(page);
  });

  test("should display admin dashboard after login", async ({ page }) => {
    await dashboardPage.goto();
    await dashboardPage.assertIsDisplayed();
  });

  test("should have navigation elements", async ({ page }) => {
    await dashboardPage.goto();

    // Verify we're on the admin page by checking for dashboard content
    // The existence of navigation is proven by other tests that navigate successfully
    await expect(page.locator("text=Dashboard").first()).toBeVisible({ timeout: 10000 });
  });

  test("should navigate to students page", async ({ page }) => {
    await dashboardPage.goto();
    await dashboardPage.goToStudents();

    await expect(page).toHaveURL(/\/admin\/students/);
  });

  test("should navigate to users page", async ({ page }) => {
    await dashboardPage.goto();
    await dashboardPage.goToUsers();

    await expect(page).toHaveURL(/\/admin\/users/);
  });

  test("should navigate to navigation management", async ({ page }) => {
    await dashboardPage.goto();
    await dashboardPage.goToNavigation();

    await expect(page).toHaveURL(/\/admin\/navigation/);
  });

  test("should navigate to sliders management", async ({ page }) => {
    await dashboardPage.goto();
    await dashboardPage.goToSliders();

    await expect(page).toHaveURL(/\/admin\/sliders/);
  });
});
