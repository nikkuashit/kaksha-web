/**
 * Admin Dashboard Page Object Model
 * Encapsulates admin dashboard interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class AdminDashboardPage {
  readonly page: Page;
  readonly sidebar: Locator;
  readonly userMenu: Locator;
  readonly logoutButton: Locator;
  readonly dashboardHeading: Locator;

  constructor(page: Page) {
    this.page = page;
    // The admin sidebar is an aside element with nested nav
    this.sidebar = page.locator("aside").first();
    this.userMenu = page.locator("button").filter({ hasText: /ChevronDown/i }).or(
      page.locator('button:has([class*="ChevronDown"])')
    ).or(page.locator('header button').last());
    this.logoutButton = page.getByRole("button", { name: /logout|sign out/i });
    this.dashboardHeading = page.getByRole("heading", {
      name: /dashboard|admin/i,
    });
  }

  /**
   * Navigate to admin dashboard
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/dashboard");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to a specific admin section
   */
  async navigateTo(section: string): Promise<void> {
    // Look for link within the sidebar nav
    const link = this.sidebar.locator("nav").getByRole("link", {
      name: new RegExp(section, "i"),
    });
    await link.click();
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to students section
   */
  async goToStudents(): Promise<void> {
    await this.page.goto("/admin/students");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to navigation management section
   */
  async goToNavigation(): Promise<void> {
    await this.page.goto("/admin/navigation");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to users management section
   */
  async goToUsers(): Promise<void> {
    await this.page.goto("/admin/users");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to sliders section
   */
  async goToSliders(): Promise<void> {
    await this.page.goto("/admin/sliders");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Logout
   */
  async logout(): Promise<void> {
    // Try direct logout button first
    if (await this.logoutButton.isVisible()) {
      await this.logoutButton.click();
    } else {
      // Try user menu dropdown
      await this.userMenu.click();
      await this.page
        .getByRole("menuitem", { name: /logout|sign out/i })
        .click();
    }
    await expect(this.page).toHaveURL(/\/(auth|login)/, { timeout: 10000 });
  }

  /**
   * Assert dashboard is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.page).toHaveURL(/\/admin/, { timeout: 10000 });
  }

  /**
   * Get the current user name displayed in UI
   */
  async getCurrentUserName(): Promise<string> {
    const userNameElement = this.page.locator(
      '[class*="user-name"], [data-testid="user-name"]'
    );
    if (await userNameElement.isVisible()) {
      return (await userNameElement.textContent()) ?? "";
    }
    return "";
  }
}
