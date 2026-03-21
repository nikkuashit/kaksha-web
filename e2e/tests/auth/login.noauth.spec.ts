/**
 * Login E2E Tests (No Auth Required)
 * Tests the login page functionality.
 */

import { test, expect } from "@playwright/test";
import { LoginPage } from "../../pages";

test.describe("Login Page", () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test("should display login form", async () => {
    await loginPage.assertIsDisplayed();
  });

  test("should show error with invalid credentials", async ({ page }) => {
    await loginPage.fillCredentials("invaliduser", "wrongpassword");
    await loginPage.submit();

    // Wait for error message - displayed in destructive styling
    // The error message contains "error" text
    const errorMessage = page.locator(".text-destructive, [role='alert']").first();
    await expect(errorMessage).toBeVisible({ timeout: 15000 });

    // Should still be on auth page (login failed)
    await expect(page).toHaveURL(/\/auth/);
  });

  test("should login successfully with valid admin credentials", async ({
    page,
  }) => {
    // Import TEST_USERS for consistency
    const { TEST_USERS } = await import("../../fixtures/auth.fixtures");

    // Fill credentials
    await loginPage.fillCredentials(
      TEST_USERS.admin.username,
      TEST_USERS.admin.password
    );

    // Submit and wait for response
    await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes("/auth/login") && resp.status() === 200,
        { timeout: 15000 }
      ).catch(() => {
        // If no successful response, check for error message
      }),
      loginPage.submit(),
    ]);

    // Wait for network to settle after submission
    await page.waitForLoadState("networkidle");

    // Check if there's an error message displayed
    const errorMessage = page.locator(".text-destructive, [role='alert']").first();
    const hasError = await errorMessage.isVisible().catch(() => false);
    if (hasError) {
      const errorText = await errorMessage.textContent();
      console.log("Login error:", errorText);
    }

    // Should be redirected to admin dashboard
    await expect(page).toHaveURL(/\/admin/, { timeout: 15000 });
  });

  test("should have required field validation", async ({ page }) => {
    // Try to submit empty form
    await loginPage.submit();

    // Should stay on login page
    await expect(page).toHaveURL(/\/auth/);
  });

  test("should allow password visibility toggle", async ({ page }) => {
    // Fill password
    await loginPage.fillCredentials("test", "testpassword");

    // Check password is hidden by default
    const passwordInput = page.locator('input[type="password"]').first();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Look for show/hide password button
    const toggleButton = page.getByRole("button", {
      name: /show|hide|toggle.*password/i,
    });

    // If toggle exists, test it
    if (await toggleButton.isVisible()) {
      await toggleButton.click();

      // Password should now be visible
      const textInput = page.locator('input[type="text"]').first();
      await expect(textInput).toBeVisible();
    }
  });
});
