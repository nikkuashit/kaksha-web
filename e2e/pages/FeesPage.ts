/**
 * Fees Page Object Model
 * Encapsulates fee management interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class FeesPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly structuresTab: Locator;
  readonly categoriesTab: Locator;
  readonly discountsTab: Locator;
  readonly studentFeesTab: Locator;
  readonly paymentsTab: Locator;
  readonly reportsTab: Locator;
  readonly addButton: Locator;
  readonly dataTable: Locator;
  readonly modal: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly searchInput: Locator;
  readonly academicYearFilter: Locator;
  readonly gradeFilter: Locator;
  readonly categoryFilter: Locator;
  readonly statusFilter: Locator;
  readonly statsGrid: Locator;
  readonly collectPaymentButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /fee management/i });
    this.structuresTab = page.getByRole("button", { name: /fee structures/i });
    this.categoriesTab = page.getByRole("button", { name: /categories/i });
    this.discountsTab = page.getByRole("button", { name: /discounts/i });
    this.studentFeesTab = page.getByRole("button", { name: /collection/i });
    this.paymentsTab = page.getByRole("button", { name: /collection/i }); // Same as studentFeesTab
    this.reportsTab = page.getByRole("button", { name: /reports/i });
    this.addButton = page.getByRole("button", { name: /add|create|new/i });
    this.dataTable = page.getByRole("table");
    this.modal = page.locator('[role="dialog"], [class*="modal"]');
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [class*="animate-spin"]'
    );
    this.emptyState = page.locator("text=/no.*found/i");
    this.searchInput = page.getByPlaceholder(/search/i);
    this.academicYearFilter = page.locator("select").filter({ hasText: /academic year/i });
    this.gradeFilter = page.locator("select").filter({ hasText: /grade|class/i });
    this.categoryFilter = page.locator("select").filter({ hasText: /category/i });
    this.statusFilter = page.locator("select").filter({ hasText: /status/i });
    this.statsGrid = page.locator('[class*="grid"]').first();
    this.collectPaymentButton = page.getByRole("button", { name: /collect payment/i });
  }

  /**
   * Navigate to fees page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/fees");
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
  async switchTab(tab: "structures" | "categories" | "discounts" | "studentFees" | "payments" | "reports" | "collection"): Promise<void> {
    const tabMap = {
      structures: this.structuresTab,
      categories: this.categoriesTab,
      discounts: this.discountsTab,
      studentFees: this.studentFeesTab,
      payments: this.studentFeesTab, // Collection tab handles both
      collection: this.studentFeesTab,
      reports: this.reportsTab,
    };
    await tabMap[tab].click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Click add button
   */
  async clickAdd(): Promise<void> {
    await this.addButton.click();
    await expect(this.modal).toBeVisible({ timeout: 5000 });
  }

  /**
   * Search in the current tab
   */
  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(500);
  }

  /**
   * Get number of rows in the table
   */
  async getRowCount(): Promise<number> {
    const rows = this.dataTable.locator("tbody tr");
    return await rows.count();
  }

  /**
   * Click edit button for an item
   */
  async clickEdit(itemName: string): Promise<void> {
    const row = this.dataTable.locator("tbody tr", { hasText: itemName });
    const editButton = row.getByRole("button").filter({ has: this.page.locator('[class*="pencil"], svg') }).first();
    await editButton.click();
  }

  /**
   * Click delete button for an item
   */
  async clickDelete(itemName: string): Promise<void> {
    const row = this.dataTable.locator("tbody tr", { hasText: itemName });
    const deleteButton = row.locator('button[title="Delete"], button:has(svg[class*="trash"])');
    await deleteButton.click();
  }

  /**
   * Click view receipt button for a payment
   */
  async clickViewReceipt(receiptNumber: string): Promise<void> {
    const row = this.dataTable.locator("tbody tr", { hasText: receiptNumber });
    const viewButton = row.locator('button[title*="receipt"], button[title="View"]');
    await viewButton.click();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert data table is visible
   */
  async assertTableVisible(): Promise<void> {
    await expect(this.dataTable).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert empty state is displayed
   */
  async assertEmptyStateDisplayed(): Promise<void> {
    await expect(this.emptyState).toBeVisible();
  }

  /**
   * Assert item exists in table
   */
  async assertItemExists(itemName: string): Promise<void> {
    const row = this.dataTable.locator("tbody tr", { hasText: itemName });
    await expect(row).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert item does not exist in table
   */
  async assertItemNotExists(itemName: string): Promise<void> {
    const row = this.dataTable.locator("tbody tr", { hasText: itemName });
    await expect(row).not.toBeVisible({ timeout: 5000 });
  }

  /**
   * Close modal
   */
  async closeModal(): Promise<void> {
    const closeButton = this.modal.getByRole("button", { name: /close|cancel|×/i });
    await closeButton.click();
  }

  /**
   * Get stats values from stats grid
   */
  async getStatsValues(): Promise<{ [key: string]: string }> {
    const cards = this.page.locator('[class*="rounded-xl"]');
    const count = await cards.count();
    const stats: { [key: string]: string } = {};
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      const label = await card.locator('[class*="text-muted"]').textContent();
      const value = await card.locator('[class*="font-bold"], [class*="text-xl"]').textContent();
      if (label && value) {
        stats[label.trim().toLowerCase()] = value.trim();
      }
    }
    return stats;
  }

  /**
   * Filter by academic year
   */
  async filterByAcademicYear(year: string): Promise<void> {
    const select = this.page.locator("select").first();
    await select.selectOption({ label: year });
    await this.page.waitForTimeout(500);
  }

  /**
   * Assert modal is visible
   */
  async assertModalVisible(): Promise<void> {
    await expect(this.modal).toBeVisible({ timeout: 5000 });
  }

  /**
   * Assert collection summary stats are displayed
   */
  async assertCollectionSummaryDisplayed(): Promise<void> {
    const summarySection = this.page.locator("text=/collection|summary/i");
    await expect(summarySection).toBeVisible();
  }
}
