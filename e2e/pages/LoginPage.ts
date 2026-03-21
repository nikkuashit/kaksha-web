/**
 * Login Page Object Model
 * Encapsulates login page interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly forgotPasswordLink: Locator;

  constructor(page: Page) {
    this.page = page;
    // Use the specific id from the auth.tsx login form
    this.usernameInput = page.locator("input#identifier");
    this.passwordInput = page.locator('input[type="password"]').first();
    this.submitButton = page.getByRole("button", {
      name: /sign in|login|submit/i,
    });
    this.errorMessage = page.locator(
      '[role="alert"], .error-message, .text-red-500, .text-destructive'
    ).first();
    this.forgotPasswordLink = page.getByRole("link", {
      name: /forgot password/i,
    });
  }

  /**
   * Navigate to login page and wait for form to be ready
   */
  async goto(): Promise<void> {
    await this.page.goto("/auth");
    await this.page.waitForLoadState("networkidle");

    // Wait for the auth loading state to complete and form to appear
    // The auth page shows a spinner while checking auth state
    await this.usernameInput.waitFor({ state: "visible", timeout: 20000 });
  }

  /**
   * Fill login form
   */
  async fillCredentials(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
  }

  /**
   * Submit login form
   */
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /**
   * Login with credentials and wait for navigation
   */
  async login(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);

    // Click submit and wait for navigation
    await this.submit();

    // Wait for network to settle
    await this.page.waitForLoadState("networkidle");

    // Wait for redirect to admin/dashboard/staff
    await expect(this.page).toHaveURL(/\/(admin|dashboard|staff)/, {
      timeout: 30000,
    });
  }

  /**
   * Attempt login expecting failure
   */
  async loginExpectingError(
    username: string,
    password: string
  ): Promise<void> {
    await this.fillCredentials(username, password);
    await this.submit();
    // Wait for error message
    await expect(this.errorMessage).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert login page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.submitButton).toBeVisible();
  }

  /**
   * Assert error message is displayed
   */
  async assertErrorDisplayed(): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
  }

  /**
   * Get error message text
   */
  async getErrorText(): Promise<string> {
    return (await this.errorMessage.textContent()) ?? "";
  }
}
