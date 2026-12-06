/**
 * Staff Assignments Page Object Model
 * Minimal: navigation and landing check for /staff/assignments.
 */

import { Page, Locator, expect } from "@playwright/test";

export class StaffAssignmentsPage {
  readonly page: Page;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /assignments/i }).first();
  }

  async goto(): Promise<void> {
    await this.page.goto("/staff/assignments");
    await this.page.waitForLoadState("networkidle");
  }

  async assertIsDisplayed(): Promise<void> {
    await expect(this.page).toHaveURL(/\/staff\/assignments/);
    await expect(this.heading).toBeVisible({ timeout: 10000 });
  }
}
