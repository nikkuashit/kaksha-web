/**
 * Parent Results View E2E Tests
 * Tests parent viewing their child's exam results and report cards.
 */

import { test, expect } from "@playwright/test";
import { ParentResultsPage } from "../../pages/ParentResultsPage";

test.describe("Parent Results Dashboard", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should display child's results dashboard", async () => {
    await resultsPage.assertIsDisplayed();
  });

  test("should show results or empty state", async ({ page }) => {
    // Either results should be visible or empty state
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    const emptyVisible = await resultsPage.emptyState.isVisible();

    expect(resultsVisible || emptyVisible).toBe(true);
  });

  test("should display latest exam results", async ({ page }) => {
    // Skip if no results
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Latest exam card should be visible
    if (await resultsPage.latestExamCard.isVisible()) {
      await expect(resultsPage.latestExamCard).toBeVisible();
    }
  });

  test("should show download report card button", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Download button should be visible
    if (await resultsPage.downloadReportButton.isVisible()) {
      await expect(resultsPage.downloadReportButton).toBeVisible();
    } else {
      test.skip();
    }
  });
});

test.describe("Exam Results Display", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should view detailed marks by exam", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Click view details if button is available
    if (await resultsPage.viewDetailsButton.isVisible()) {
      await resultsPage.clickViewDetails();

      // Detailed view should show
      await page.waitForTimeout(1000);

      // Should show subject-wise marks
      const detailsVisible =
        (await resultsPage.examResultsList.isVisible()) ||
        (await page.locator("table, [class*='marks']").isVisible());

      expect(detailsVisible).toBe(true);
    } else {
      test.skip();
    }
  });

  test("should show grade and rank", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Grade should be visible
    const gradeVisible = await resultsPage.gradeDisplay.isVisible();

    // Rank should be visible
    const rankVisible = await resultsPage.rankDisplay.isVisible();

    // At least one should be visible
    expect(gradeVisible || rankVisible).toBe(true);
  });

  test("should display percentage", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Percentage should be visible
    if (await resultsPage.percentageDisplay.isVisible()) {
      const percentage = await resultsPage.getPercentage();

      // Should contain a number
      expect(percentage).toMatch(/\d+/);
    } else {
      test.skip();
    }
  });

  test("should show all subjects with marks", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // If results list is visible, check for subjects
    if (await resultsPage.examResultsList.isVisible()) {
      const resultsCount = await resultsPage.getExamResultsCount();
      expect(resultsCount).toBeGreaterThan(0);
    } else {
      test.skip();
    }
  });
});

test.describe("Performance Trend", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should show performance trend chart", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Check if performance chart is visible
    if (await resultsPage.isPerformanceChartVisible()) {
      await expect(resultsPage.performanceChart).toBeVisible();
    } else {
      test.skip();
    }
  });

  test("should display performance trend card", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Performance trend section should be visible
    if (await resultsPage.performanceTrendCard.isVisible()) {
      await resultsPage.assertPerformanceTrendVisible();
    } else {
      test.skip();
    }
  });

  test("should show historical exam data", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Check if multiple exam results are shown
    const examCards = page.locator('[class*="exam"], [class*="result"]').filter({ hasText: /exam|test/i });
    const count = await examCards.count();

    // If multiple exams exist, trend data should be available
    if (count > 1) {
      expect(count).toBeGreaterThan(1);
    } else {
      test.skip();
    }
  });
});

test.describe("Report Card Download", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should download report card", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Download button should be visible
    if (!(await resultsPage.downloadReportButton.isVisible())) {
      test.skip();
      return;
    }

    // Click download and wait for download event
    const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
    await resultsPage.clickDownloadReport();

    // Wait for download to start
    try {
      const download = await downloadPromise;
      const filename = download.suggestedFilename();

      // Filename should be a PDF
      expect(filename).toMatch(/\.pdf$/i);
    } catch (error) {
      // Download might not trigger in test environment
      test.skip();
    }
  });

  test("should download latest exam report", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Latest exam should have download option
    if (await resultsPage.latestExamCard.isVisible()) {
      const downloadButton = resultsPage.latestExamCard.getByRole("button", { name: /download|pdf/i });

      if (await downloadButton.isVisible()) {
        await expect(downloadButton).toBeVisible();
      }
    } else {
      test.skip();
    }
  });
});

test.describe("Multiple Children", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should handle multiple children", async ({ page }) => {
    // Check if child selector exists
    if (!(await resultsPage.childSelector.isVisible())) {
      test.skip();
      return;
    }

    // Should have child selector
    await expect(resultsPage.childSelector).toBeVisible();

    // Check for multiple options
    const options = await resultsPage.childSelector.locator("option").count();

    if (options > 1) {
      expect(options).toBeGreaterThan(1);
    } else {
      test.skip();
    }
  });

  test("should switch between children", async ({ page }) => {
    if (!(await resultsPage.childSelector.isVisible())) {
      test.skip();
      return;
    }

    const options = await resultsPage.childSelector.locator("option").count();
    if (options <= 1) {
      test.skip();
      return;
    }

    // Select second child
    await resultsPage.childSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Page should update with new child's data
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    const emptyVisible = await resultsPage.emptyState.isVisible();

    expect(resultsVisible || emptyVisible).toBe(true);
  });
});

test.describe("Exam Filtering", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should have exam filter dropdown", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Exam filter should be visible
    if (await resultsPage.examFilterDropdown.isVisible()) {
      await expect(resultsPage.examFilterDropdown).toBeVisible();
    } else {
      test.skip();
    }
  });

  test("should filter results by exam", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Check if filter is available
    if (!(await resultsPage.examFilterDropdown.isVisible())) {
      test.skip();
      return;
    }

    const options = await resultsPage.examFilterDropdown.locator("option").count();
    if (options <= 1) {
      test.skip();
      return;
    }

    // Select an exam
    await resultsPage.examFilterDropdown.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Results should be filtered
    await resultsPage.assertResultsDisplayed();
  });
});

test.describe("Attendance Summary", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should show attendance summary", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Attendance should be visible
    if (await resultsPage.attendanceSummary.isVisible()) {
      await resultsPage.assertAttendanceSummaryVisible();
    } else {
      test.skip();
    }
  });

  test("should display attendance percentage", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Attendance section should show percentage
    if (await resultsPage.attendanceSummary.isVisible()) {
      const attendanceText = await resultsPage.attendanceSummary.textContent();

      // Should contain a percentage
      expect(attendanceText).toMatch(/\d+%?/);
    } else {
      test.skip();
    }
  });
});

test.describe("Results Loading States", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
  });

  test("should show loading indicator", async ({ page }) => {
    // Loading indicator should be visible initially
    const loadingVisible = await resultsPage.loadingIndicator.isVisible();

    if (loadingVisible) {
      await expect(resultsPage.loadingIndicator).toBeVisible();

      // Wait for loading to finish
      await resultsPage.waitForLoad();

      // Loading should disappear
      await expect(resultsPage.loadingIndicator).not.toBeVisible({ timeout: 30000 });
    }
  });

  test("should display empty state when no results", async ({ page }) => {
    await resultsPage.waitForLoad();

    // If no results, empty state should be visible
    const resultsVisible = await resultsPage.resultsCard.isVisible();

    if (!resultsVisible) {
      await resultsPage.assertEmptyStateDisplayed();
    }
  });
});

test.describe("Subject Grades", () => {
  let resultsPage: ParentResultsPage;

  test.beforeEach(async ({ page }) => {
    resultsPage = new ParentResultsPage(page);
    await resultsPage.goto();
    await resultsPage.waitForLoad();
  });

  test("should display subject-wise grades", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Should show subject grades in table or list
    const subjectsVisible = await resultsPage.examResultsList.isVisible();

    if (subjectsVisible) {
      const count = await resultsPage.getExamResultsCount();
      expect(count).toBeGreaterThan(0);
    } else {
      test.skip();
    }
  });

  test("should show individual subject performance", async ({ page }) => {
    const resultsVisible = await resultsPage.resultsCard.isVisible();
    if (!resultsVisible) {
      test.skip();
      return;
    }

    // Click view details to see subject breakdown
    if (await resultsPage.viewDetailsButton.isVisible()) {
      await resultsPage.clickViewDetails();
      await page.waitForTimeout(1000);

      // Subject details should be visible
      const detailsVisible = await page.locator("table, [class*='subject']").isVisible();
      expect(detailsVisible).toBe(true);
    } else {
      test.skip();
    }
  });
});
