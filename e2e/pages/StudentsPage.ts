/**
 * Students Page Object Model
 * Encapsulates student management interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class StudentsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly addStudentButton: Locator;
  readonly searchInput: Locator;
  readonly studentsTable: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /students/i });
    this.addStudentButton = page.getByRole("button", {
      name: /add student|new student|create/i,
    });
    this.searchInput = page.getByPlaceholder(/search/i);
    this.studentsTable = page.getByRole("table");
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [role="progressbar"]'
    );
    this.emptyState = page.locator(
      '[class*="empty"], [data-testid="empty-state"]'
    );
  }

  /**
   * Navigate to students page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/students");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for page to load
   */
  async waitForLoad(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10000 });
    // Wait for loading to finish
    if (await this.loadingIndicator.isVisible()) {
      await expect(this.loadingIndicator).not.toBeVisible({ timeout: 30000 });
    }
  }

  /**
   * Search for students
   */
  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(500); // Debounce
  }

  /**
   * Click add student button
   */
  async clickAddStudent(): Promise<void> {
    await this.addStudentButton.click();
  }

  /**
   * Get number of rows in the table
   */
  async getRowCount(): Promise<number> {
    const rows = this.studentsTable.locator("tbody tr");
    return await rows.count();
  }

  /**
   * Click on a student row by admission number
   */
  async clickStudentRow(admissionNumber: string): Promise<void> {
    const row = this.studentsTable.locator("tbody tr", {
      hasText: admissionNumber,
    });
    await row.click();
  }

  /**
   * Click edit button for a student
   */
  async clickEditStudent(admissionNumber: string): Promise<void> {
    const row = this.studentsTable.locator("tbody tr", {
      hasText: admissionNumber,
    });
    const editButton = row.getByRole("button", { name: /edit/i });
    await editButton.click();
  }

  /**
   * Click delete button for a student
   */
  async clickDeleteStudent(admissionNumber: string): Promise<void> {
    const row = this.studentsTable.locator("tbody tr", {
      hasText: admissionNumber,
    });
    const deleteButton = row.getByRole("button", { name: /delete/i });
    await deleteButton.click();
  }

  /**
   * Confirm delete dialog
   */
  async confirmDelete(): Promise<void> {
    const confirmButton = this.page.getByRole("button", {
      name: /confirm|yes|delete/i,
    });
    await confirmButton.click();
  }

  /**
   * Cancel delete dialog
   */
  async cancelDelete(): Promise<void> {
    const cancelButton = this.page.getByRole("button", {
      name: /cancel|no/i,
    });
    await cancelButton.click();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert student exists in table
   */
  async assertStudentExists(admissionNumber: string): Promise<void> {
    const row = this.studentsTable.locator("tbody tr", {
      hasText: admissionNumber,
    });
    await expect(row).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert student does not exist in table
   */
  async assertStudentNotExists(admissionNumber: string): Promise<void> {
    const row = this.studentsTable.locator("tbody tr", {
      hasText: admissionNumber,
    });
    await expect(row).not.toBeVisible({ timeout: 5000 });
  }
}
