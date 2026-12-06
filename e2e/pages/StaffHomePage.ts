/**
 * Staff Home Page Object Model
 * The teacher dashboard at /staff and its sidebar navigation.
 */

import { Page, Locator, expect } from "@playwright/test";

export class StaffHomePage {
  readonly page: Page;
  readonly greeting: Locator;
  readonly mainNav: Locator;
  readonly staffNavLinks: Locator;
  readonly adminLinks: Locator;
  readonly accessDenied: Locator;

  constructor(page: Page) {
    this.page = page;
    // "Good Morning/Afternoon/Evening, <name>!"
    this.greeting = page.getByRole("heading", { name: /good (morning|afternoon|evening)/i });
    // Desktop sidebar and mobile drawer share this label; take the visible one
    this.mainNav = page.getByRole("navigation", { name: /main navigation/i }).first();
    this.staffNavLinks = page.locator('a[href^="/staff"]');
    this.adminLinks = page.locator('a[href^="/admin"]');
    this.accessDenied = page.getByRole("heading", { name: /access denied/i });
  }

  async goto(): Promise<void> {
    await this.page.goto("/staff");
    await this.page.waitForLoadState("networkidle");
  }

  async waitForLoad(): Promise<void> {
    await expect(this.greeting).toBeVisible({ timeout: 20000 });
  }

  navLink(path: string): Locator {
    return this.mainNav.locator(`a[href="${path}"]`);
  }
}
