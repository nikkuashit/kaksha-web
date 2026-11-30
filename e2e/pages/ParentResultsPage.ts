/**
 * Parent Results Page Object Model
 * Encapsulates parent results viewing interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class ParentResultsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly childSelector: Locator;
  readonly resultsCard: Locator;
  readonly examResultsList: Locator;
  readonly performanceChart: Locator;
  readonly downloadReportButton: Locator;
  readonly viewDetailsButton: Locator;
  readonly gradeDisplay: Locator;
  readonly rankDisplay: Locator;
  readonly percentageDisplay: Locator;
  readonly attendanceSummary: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly latestExamCard: Locator;
  readonly examFilterDropdown: Locator;
  readonly performanceTrendCard: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /results|academic performance/i });
    this.childSelector = page.locator("select").filter({ hasText: /select child|student/i });
    this.resultsCard = page.locator('[class*="card"], [class*="rounded"]').filter({ hasText: /exam|result/i });
    this.examResultsList = page.locator('[class*="results"], table, [class*="list"]');
    this.performanceChart = page.locator('[class*="chart"], canvas, svg').first();
    this.downloadReportButton = page.getByRole("button", { name: /download|report card|pdf/i });
    this.viewDetailsButton = page.getByRole("button", { name: /view details|see more/i });
    this.gradeDisplay = page.locator('[class*="grade"]').first();
    this.rankDisplay = page.locator("text=/rank:|position:/i").first();
    this.percentageDisplay = page.locator("text=/%|percentage/i").first();
    this.attendanceSummary = page.locator("text=/attendance/i").first();
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [class*="animate-spin"]'
    );
    this.emptyState = page.locator("text=/no results|no exams/i");
    this.latestExamCard = page.locator('[class*="latest"], [class*="recent"]').first();
    this.examFilterDropdown = page.locator("select").filter({ hasText: /all exams|filter/i });
    this.performanceTrendCard = page.locator('[class*="trend"], [class*="performance"]').first();
  }

  /**
   * Navigate to parent results page
   */
  async goto(): Promise<void> {
    await this.page.goto("/parent/results");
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
   * Select child (for parents with multiple children)
   */
  async selectChild(childName: string): Promise<void> {
    await this.childSelector.selectOption({ label: childName });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click download report card button
   */
  async clickDownloadReport(): Promise<void> {
    await this.downloadReportButton.click();
    // Wait for download to start
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click view details button for an exam
   */
  async clickViewDetails(examName?: string): Promise<void> {
    if (examName) {
      const examCard = this.page.locator('[class*="card"], [class*="item"]', { hasText: examName });
      const detailsButton = examCard.getByRole("button", { name: /view details|details|see more/i });
      await detailsButton.click();
    } else {
      await this.viewDetailsButton.first().click();
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Filter results by exam
   */
  async filterByExam(examName: string): Promise<void> {
    await this.examFilterDropdown.selectOption({ label: examName });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get grade for a subject
   */
  async getSubjectGrade(subjectName: string): Promise<string | null> {
    const subjectRow = this.page.locator('tr, [class*="item"]', { hasText: subjectName });
    const grade = await subjectRow.locator('[class*="grade"], td').last().textContent();
    return grade;
  }

  /**
   * Get total marks
   */
  async getTotalMarks(): Promise<string | null> {
    const totalRow = this.page.locator('text=/total|overall/i');
    return await totalRow.textContent();
  }

  /**
   * Get rank in class
   */
  async getRank(): Promise<string | null> {
    return await this.rankDisplay.textContent();
  }

  /**
   * Get percentage
   */
  async getPercentage(): Promise<string | null> {
    return await this.percentageDisplay.textContent();
  }

  /**
   * Check if performance chart is visible
   */
  async isPerformanceChartVisible(): Promise<boolean> {
    return await this.performanceChart.isVisible();
  }

  /**
   * Get number of exam results displayed
   */
  async getExamResultsCount(): Promise<number> {
    const items = this.examResultsList.locator('[class*="item"], tr');
    return await items.count();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert results are displayed
   */
  async assertResultsDisplayed(): Promise<void> {
    await expect(this.resultsCard.first()).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert empty state is displayed
   */
  async assertEmptyStateDisplayed(): Promise<void> {
    await expect(this.emptyState).toBeVisible();
  }

  /**
   * Assert exam result exists
   */
  async assertExamResultExists(examName: string): Promise<void> {
    const examCard = this.page.locator('[class*="card"], [class*="item"]', { hasText: examName });
    await expect(examCard).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert grade is displayed for subject
   */
  async assertSubjectGradeDisplayed(subjectName: string, expectedGrade: string): Promise<void> {
    const grade = await this.getSubjectGrade(subjectName);
    expect(grade).toContain(expectedGrade);
  }

  /**
   * Assert rank is displayed
   */
  async assertRankDisplayed(): Promise<void> {
    await expect(this.rankDisplay).toBeVisible();
  }

  /**
   * Assert performance trend is visible
   */
  async assertPerformanceTrendVisible(): Promise<void> {
    await expect(this.performanceTrendCard).toBeVisible();
  }

  /**
   * Assert attendance summary is visible
   */
  async assertAttendanceSummaryVisible(): Promise<void> {
    await expect(this.attendanceSummary).toBeVisible();
  }
}
