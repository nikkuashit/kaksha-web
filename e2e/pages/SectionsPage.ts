/**
 * Sections Page Object Model
 * Encapsulates section management and section detail interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class SectionsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly sectionsTable: Locator;
  readonly loadingIndicator: Locator;

  constructor(page: Page) {
    this.page = page;
    // Use exact match to avoid matching "No sections found"
    this.heading = page.getByRole("heading", { name: "Sections", exact: true });
    this.sectionsTable = page.getByRole("table");
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [role="progressbar"], [class*="animate-spin"]'
    );
  }

  /**
   * Navigate to sections list page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/sections");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for page to load
   */
  async waitForLoad(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 15000 });
    // Wait for loading spinner to disappear
    if (await this.loadingIndicator.first().isVisible()) {
      await expect(this.loadingIndicator.first()).not.toBeVisible({
        timeout: 30000,
      });
    }
  }

  /**
   * Assert sections page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Get number of rows in the sections table
   */
  async getRowCount(): Promise<number> {
    const rows = this.sectionsTable.locator("tbody tr");
    return await rows.count();
  }

  /**
   * Click the View button for a section by its name (e.g. "5A", "6B")
   */
  async clickViewSection(sectionName: string): Promise<void> {
    const row = this.sectionsTable.locator("tbody tr", {
      hasText: sectionName,
    });
    // Look for an eye icon / view button
    const viewButton = row.getByRole("button", { name: /view|detail/i }).or(
      row.locator('[title*="View"], [title*="Detail"], a[href*="sections_"]')
    );
    await viewButton.first().click();
  }

  /**
   * Navigate directly to a section detail page
   */
  async gotoDetail(sectionId: string): Promise<void> {
    await this.page.goto(`/admin/sections_/${sectionId}`);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for section detail page to load
   */
  async waitForDetailLoad(): Promise<void> {
    // Wait for the section title to appear (e.g., "Class 5 - Section A")
    await this.page
      .locator("h1")
      .filter({ hasText: /class|section/i })
      .waitFor({ state: "visible", timeout: 15000 });
    // Wait for spinner to disappear
    if (await this.loadingIndicator.first().isVisible()) {
      await expect(this.loadingIndicator.first()).not.toBeVisible({
        timeout: 30000,
      });
    }
  }

  /**
   * Assert section detail page is displayed
   */
  async assertDetailIsDisplayed(): Promise<void> {
    await expect(
      this.page.locator("h1").filter({ hasText: /class|section/i })
    ).toBeVisible();
  }

  /**
   * Click on a tab in the section detail page
   */
  async clickTab(
    tabName:
      | "Overview"
      | "Subjects & Teachers"
      | "Exams"
      | "Fees"
      | "Seating"
      | "Seating Arrangement"
  ): Promise<void> {
    await this.page
      .getByRole("button", { name: tabName })
      .click();
  }

  /**
   * Assert the Overview tab content is visible
   */
  async assertOverviewTabVisible(): Promise<void> {
    await expect(
      this.page.getByText("Section Information")
    ).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert the Seating Arrangement tab content is visible
   */
  async assertSeatingTabVisible(): Promise<void> {
    // The seating tab should show the seating grid or a "no layout" message
    const gridOrMessage = this.page
      .locator("text=BLACKBOARD, text=No room layout, text=Auto-Assign")
      .first();
    await expect(gridOrMessage).toBeVisible({ timeout: 15000 });
  }

  /**
   * Assert the Subjects & Teachers tab content is visible
   */
  async assertSubjectsTabVisible(): Promise<void> {
    // The subjects tab shows a table with Subject/Teacher columns or "No Subjects Configured"
    const content = this.page
      .getByText("Subjects & Teachers")
      .or(this.page.getByText("No Subjects Configured"));
    await expect(content.first()).toBeVisible({ timeout: 15000 });
  }

  /**
   * Assert the Exams tab content is visible
   */
  async assertExamsTabVisible(): Promise<void> {
    // The exams tab shows header with exam count or "No exams created" message
    const content = this.page
      .getByRole("button", { name: /create exam/i })
      .or(this.page.getByText(/no exams created/i));
    await expect(content.first()).toBeVisible({ timeout: 15000 });
  }

  /**
   * Assert the Fees tab content is visible
   */
  async assertFeesTabVisible(): Promise<void> {
    // The fees tab shows "Grade Fee Structures" or "No fee structures"
    const content = this.page
      .getByText("Grade Fee Structures")
      .or(this.page.getByText(/no fee structures/i));
    await expect(content.first()).toBeVisible({ timeout: 15000 });
  }

  /**
   * Click Auto-Assign button on the seating tab
   */
  async clickAutoAssign(): Promise<void> {
    await this.page
      .getByRole("button", { name: /auto.?assign/i })
      .click();
  }

  /**
   * Click Clear Seating button
   */
  async clickClearSeating(): Promise<void> {
    await this.page
      .getByRole("button", { name: /clear/i })
      .click();
  }

  /**
   * Confirm a dialog/confirmation
   */
  async confirmDialog(): Promise<void> {
    await this.page
      .getByRole("button", { name: /confirm|yes|ok/i })
      .click();
  }

  /**
   * Assert a desk cell has a student name
   */
  async assertDeskHasStudent(studentName: string): Promise<void> {
    await expect(
      this.page.locator(`[title*="${studentName}"]`)
    ).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert unassigned panel shows a count
   */
  async assertUnassignedCount(count: number): Promise<void> {
    await expect(
      this.page.getByText(`Unassigned (${count})`)
    ).toBeVisible({ timeout: 10000 });
  }

  /**
   * Click the Back button on the detail page
   */
  async clickBack(): Promise<void> {
    // The back button is the first button with an ArrowLeft icon
    await this.page
      .locator("button")
      .filter({ has: this.page.locator('svg.lucide-arrow-left') })
      .first()
      .click();
  }

  /**
   * Assert student photo is displayed in the seating grid
   */
  async assertStudentPhotoVisible(altText: string): Promise<void> {
    await expect(
      this.page.getByAltText(altText)
    ).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert student initials are displayed (no photo)
   */
  async assertStudentInitialsVisible(initials: string): Promise<void> {
    await expect(
      this.page.getByText(initials, { exact: true }).first()
    ).toBeVisible({ timeout: 10000 });
  }
}
