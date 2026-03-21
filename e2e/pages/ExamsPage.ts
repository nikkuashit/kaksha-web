/**
 * Exams Page Object Model
 * Encapsulates exam management interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class ExamsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly createExamButton: Locator;
  readonly examsTab: Locator;
  readonly marksTab: Locator;
  readonly settingsTab: Locator;
  readonly examTypeFilter: Locator;
  readonly academicYearFilter: Locator;
  readonly classFilter: Locator;
  readonly subjectFilter: Locator;
  readonly examsTable: Locator;
  readonly examModal: Locator;
  readonly marksEntrySheet: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly examSelector: Locator;
  readonly statsGrid: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByText("Exam Management");
    this.createExamButton = page.getByRole("button", { name: /create exam/i });
    this.examsTab = page.getByRole("button", { name: /^exams$/i });
    this.marksTab = page.getByRole("button", { name: /grade entry/i });
    this.settingsTab = page.getByRole("button", { name: /exam types & scales/i });
    this.examTypeFilter = page.locator("select").filter({ hasText: /all exam types/i });
    this.academicYearFilter = page.locator("select").filter({ hasText: /all academic years/i });
    this.classFilter = page.locator("select").filter({ hasText: /all classes/i });
    this.subjectFilter = page.locator("select").filter({ hasText: /all subjects/i });
    this.examsTable = page.getByRole("table");
    this.examModal = page.locator('[role="dialog"], [class*="modal"]');
    this.marksEntrySheet = page.locator('[class*="marks"], table');
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [class*="animate-spin"]'
    );
    this.emptyState = page.locator("text=No Exams Found");
    this.examSelector = page.locator("select").filter({ hasText: /choose an exam/i });
    this.statsGrid = page.locator('[class*="grid"]').first();
  }

  /**
   * Navigate to exams page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/exams");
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
  async switchTab(tab: "exams" | "marks" | "settings"): Promise<void> {
    const tabButton = tab === "exams" ? this.examsTab : tab === "marks" ? this.marksTab : this.settingsTab;
    await tabButton.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Click create exam button
   */
  async clickCreateExam(): Promise<void> {
    await this.createExamButton.click();
    await expect(this.examModal).toBeVisible({ timeout: 5000 });
  }

  /**
   * Get number of rows in exams table
   */
  async getExamRowCount(): Promise<number> {
    const rows = this.examsTable.locator("tbody tr");
    return await rows.count();
  }

  /**
   * Click edit button for an exam
   */
  async clickEditExam(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    const editButton = row.getByRole("button").filter({ has: this.page.locator('[class*="pencil"], svg') }).first();
    await editButton.click();
  }

  /**
   * Click delete button for an exam
   */
  async clickDeleteExam(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    const deleteButton = row.locator('button[title="Delete"]');
    await deleteButton.click();
  }

  /**
   * Click enter marks button for an exam
   */
  async clickEnterMarks(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    const marksButton = row.locator('button[title="Enter Marks"]');
    await marksButton.click();
  }

  /**
   * Click lock/unlock button for an exam
   */
  async toggleExamLock(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    const lockButton = row.locator('button[title="Lock"], button[title="Unlock"]');
    await lockButton.click();
  }

  /**
   * Select exam in marks entry tab
   */
  async selectExamForMarks(examName: string): Promise<void> {
    await this.examSelector.selectOption({ label: examName });
    await this.page.waitForTimeout(500);
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert exams table is visible
   */
  async assertExamsTableVisible(): Promise<void> {
    await expect(this.examsTable).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert empty state is displayed
   */
  async assertEmptyStateDisplayed(): Promise<void> {
    await expect(this.emptyState).toBeVisible();
  }

  /**
   * Assert exam exists in table
   */
  async assertExamExists(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    await expect(row).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert exam does not exist in table
   */
  async assertExamNotExists(examName: string): Promise<void> {
    const row = this.examsTable.locator("tbody tr", { hasText: examName });
    await expect(row).not.toBeVisible({ timeout: 5000 });
  }

  /**
   * Close exam modal
   */
  async closeExamModal(): Promise<void> {
    const closeButton = this.examModal.getByRole("button", { name: /close|cancel|×/i });
    await closeButton.click();
  }

  /**
   * Get stats values from stats grid
   */
  async getStatsValues(): Promise<{ totalExams: string; published: string; locked: string; pendingMarks: string }> {
    const cards = this.page.locator('[class*="rounded-xl"]');
    return {
      totalExams: await cards.filter({ hasText: /total exams/i }).locator('[class*="font-bold"]').textContent() || "0",
      published: await cards.filter({ hasText: /published/i }).locator('[class*="font-bold"]').textContent() || "0",
      locked: await cards.filter({ hasText: /locked/i }).locator('[class*="font-bold"]').textContent() || "0",
      pendingMarks: await cards.filter({ hasText: /pending marks/i }).locator('[class*="font-bold"]').textContent() || "0",
    };
  }
}
