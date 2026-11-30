/**
 * Attendance Page Object Model
 * Encapsulates attendance management interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class AttendancePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly dailyTab: Locator;
  readonly reportsTab: Locator;
  readonly settingsTab: Locator;
  readonly dateInput: Locator;
  readonly classSelect: Locator;
  readonly sessionSelect: Locator;
  readonly exportButton: Locator;
  readonly attendanceSheet: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly refreshButton: Locator;
  readonly statsGrid: Locator;

  constructor(page: Page) {
    this.page = page;
    // Use level=1 to match only the main page heading, not "Today's Attendance" subheading
    this.heading = page.getByRole("heading", { name: /attendance/i, level: 1 });
    this.dailyTab = page.getByRole("button", { name: /daily attendance/i });
    this.reportsTab = page.getByRole("button", { name: /reports/i });
    this.settingsTab = page.getByRole("button", { name: /settings/i });
    this.dateInput = page.locator('input[type="date"]').first();
    this.classSelect = page.locator("select").filter({ hasText: /select class/i }).first();
    this.sessionSelect = page.locator("select").filter({ hasText: /all sessions/i }).first();
    this.exportButton = page.getByRole("button", { name: /export/i });
    this.attendanceSheet = page.locator('[class*="attendance"], table');
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [class*="animate-spin"]'
    );
    this.emptyState = page.locator("text=Select a Class");
    this.refreshButton = page.getByRole("button", { name: /refresh/i });
    this.statsGrid = page.locator('[class*="grid"]').first();
  }

  /**
   * Navigate to attendance page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/attendance");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for page to load
   */
  async waitForLoad(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10000 });
    // Wait for loading to finish
    const loadingVisible = await this.loadingIndicator.isVisible();
    if (loadingVisible) {
      await expect(this.loadingIndicator).not.toBeVisible({ timeout: 30000 });
    }
  }

  /**
   * Switch to a specific tab
   */
  async switchTab(tab: "daily" | "reports" | "settings"): Promise<void> {
    const tabButton = tab === "daily" ? this.dailyTab : tab === "reports" ? this.reportsTab : this.settingsTab;
    await tabButton.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Select a date for attendance
   */
  async selectDate(date: string): Promise<void> {
    await this.dateInput.fill(date);
    await this.page.waitForTimeout(500);
  }

  /**
   * Select a class from dropdown
   */
  async selectClass(className: string): Promise<void> {
    const select = this.page.locator("select").first();
    await select.selectOption({ label: className });
    await this.page.waitForTimeout(500);
  }

  /**
   * Click export button
   */
  async clickExport(): Promise<void> {
    await this.exportButton.click();
  }

  /**
   * Click refresh button in reports tab
   */
  async clickRefresh(): Promise<void> {
    await this.refreshButton.click();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert daily attendance tab is active
   */
  async assertDailyTabActive(): Promise<void> {
    await expect(this.dailyTab).toHaveClass(/text-primary|border-primary/);
  }

  /**
   * Assert reports tab is active
   */
  async assertReportsTabActive(): Promise<void> {
    await expect(this.reportsTab).toHaveClass(/text-primary|border-primary/);
  }

  /**
   * Assert settings tab is active
   */
  async assertSettingsTabActive(): Promise<void> {
    await expect(this.settingsTab).toHaveClass(/text-primary|border-primary/);
  }

  /**
   * Assert attendance sheet is visible
   */
  async assertAttendanceSheetVisible(): Promise<void> {
    await expect(this.attendanceSheet).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert empty state is displayed
   */
  async assertEmptyStateDisplayed(): Promise<void> {
    await expect(this.emptyState).toBeVisible();
  }

  /**
   * Get stats from the stats grid
   */
  async getStatsValues(): Promise<string[]> {
    const statsCards = this.page.locator('[class*="stats"], [class*="card"]');
    const count = await statsCards.count();
    const values: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = await statsCards.nth(i).textContent();
      if (text) values.push(text);
    }
    return values;
  }
}
