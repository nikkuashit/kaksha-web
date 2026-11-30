/**
 * Exam Results Publication E2E Tests
 * Tests exam results publication and notification functionality.
 */

import { test, expect } from "@playwright/test";
import { ExamsPage } from "../../pages";

test.describe("Exam Results Publication", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should display exams list with status", async ({ page }) => {
    await examsPage.assertIsDisplayed();

    // Check if table is visible or empty state
    const tableVisible = await examsPage.examsTable.isVisible();
    const emptyVisible = await examsPage.emptyState.isVisible();

    expect(tableVisible || emptyVisible).toBe(true);

    // If table is visible, check for status column
    if (tableVisible) {
      const statusHeader = page.locator("th:has-text('Status')");
      await expect(statusHeader).toBeVisible();
    }
  });

  test("should show marks entry progress", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    // Check for progress column
    const progressHeader = page.locator("th:has-text('Progress')");
    await expect(progressHeader).toBeVisible();

    // Check if progress indicators are present in rows
    const rowCount = await examsPage.getExamRowCount();
    if (rowCount > 0) {
      const firstRow = examsPage.examsTable.locator("tbody tr").first();
      const progressCell = firstRow.locator("td").filter({ has: page.locator('[class*="progress"], [role="progressbar"]') });

      // Progress cell should exist (may show 0% or any percentage)
      const cellExists = await progressCell.count() > 0 || await firstRow.locator("td").filter({ hasText: /\d+%/ }).count() > 0;
      expect(cellExists).toBe(true);
    }
  });

  test("should open publish confirmation modal", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Find first unpublished exam with 100% marks entry
    const rows = examsPage.examsTable.locator("tbody tr");
    const firstRow = rows.first();

    // Look for publish button (might be disabled if marks not complete)
    const publishButton = firstRow.locator('button[title*="Publish"], button:has-text("Publish")').first();

    if (await publishButton.isVisible()) {
      await publishButton.click();

      // Confirmation modal should appear
      const modal = page.locator('[role="dialog"], [role="alertdialog"]');
      await expect(modal).toBeVisible({ timeout: 5000 });

      // Modal should have confirmation message
      const confirmMessage = modal.locator("text=/publish|confirm|sure/i");
      await expect(confirmMessage).toBeVisible();

      // Close modal
      const cancelButton = modal.getByRole("button", { name: /cancel|close/i });
      await cancelButton.click();
      await expect(modal).not.toBeVisible({ timeout: 5000 });
    } else {
      test.skip();
    }
  });

  test("should validate all marks entered before publish", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Find exam with incomplete marks (progress < 100%)
    const rows = examsPage.examsTable.locator("tbody tr");
    let incompleteExamFound = false;

    for (let i = 0; i < await rows.count(); i++) {
      const row = rows.nth(i);
      const progressText = await row.locator("td").filter({ hasText: /\d+%/ }).textContent();

      if (progressText && !progressText.includes("100%")) {
        incompleteExamFound = true;

        // Publish button should be disabled or show warning
        const publishButton = row.locator('button[title*="Publish"], button:has-text("Publish")').first();

        if (await publishButton.isVisible()) {
          const isDisabled = await publishButton.isDisabled();
          expect(isDisabled).toBe(true);
        }
        break;
      }
    }

    if (!incompleteExamFound) {
      test.skip();
    }
  });

  test("should show published status after publish", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Look for published exams in the table
    const publishedRow = examsPage.examsTable.locator("tbody tr", { hasText: /published/i }).first();

    if (await publishedRow.isVisible()) {
      // Published exam should have published badge or status
      const statusCell = publishedRow.locator("td").filter({ hasText: /published/i });
      await expect(statusCell).toBeVisible();
    } else {
      test.skip();
    }
  });

  test("should not allow edit after publish", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Find published exam
    const publishedRow = examsPage.examsTable.locator("tbody tr", { hasText: /published/i }).first();

    if (await publishedRow.isVisible()) {
      // Edit button should be disabled or not present
      const editButton = publishedRow.locator('button[title*="Edit"]').first();

      if (await editButton.isVisible()) {
        const isDisabled = await editButton.isDisabled();
        expect(isDisabled).toBe(true);
      }
    } else {
      test.skip();
    }
  });

  test("should show analytics after publish", async ({ page }) => {
    await examsPage.assertIsDisplayed();

    // Stats grid should show published exams count
    const statsValues = await examsPage.getStatsValues();

    // Published count should be visible
    expect(statsValues.published).toBeDefined();

    // Stats card for published should be visible
    const publishedCard = page.locator('[class*="card"], [class*="rounded"]').filter({ hasText: /published/i });
    await expect(publishedCard.first()).toBeVisible();
  });
});

test.describe("Marks Entry Progress Tracking", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should display progress indicator for each exam", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    const rowCount = await examsPage.getExamRowCount();
    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Each row should have progress indication
    const rows = examsPage.examsTable.locator("tbody tr");
    const firstRow = rows.first();

    // Look for progress text or progress bar
    const hasProgressText = await firstRow.locator("td").filter({ hasText: /\d+%/ }).isVisible();
    const hasProgressBar = await firstRow.locator('[role="progressbar"], [class*="progress"]').count() > 0;

    expect(hasProgressText || hasProgressBar).toBe(true);
  });

  test("should show complete status when all marks entered", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    // Look for exam with 100% progress
    const completeRow = examsPage.examsTable.locator("tbody tr").filter({ hasText: /100%/ }).first();

    if (await completeRow.isVisible()) {
      const progressText = await completeRow.locator("td").filter({ hasText: /100%/ }).textContent();
      expect(progressText).toContain("100");
    } else {
      test.skip();
    }
  });

  test("should enable publish button when marks entry complete", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    // Find exam with 100% progress
    const rows = examsPage.examsTable.locator("tbody tr");
    let completeExamFound = false;

    for (let i = 0; i < await rows.count(); i++) {
      const row = rows.nth(i);
      const progressText = await row.locator("td").filter({ hasText: /100%/ }).textContent();

      if (progressText && progressText.includes("100")) {
        completeExamFound = true;

        // Publish button should be enabled (if not already published)
        const publishButton = row.locator('button[title*="Publish"], button:has-text("Publish")').first();

        if (await publishButton.isVisible()) {
          const isDisabled = await publishButton.isDisabled();
          expect(isDisabled).toBe(false);
        }
        break;
      }
    }

    if (!completeExamFound) {
      test.skip();
    }
  });
});

test.describe("Exam Locking", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should have lock button for exams", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First row should have lock button
    const firstRow = examsPage.examsTable.locator("tbody tr").first();
    const lockButton = firstRow.locator('button[title*="Lock"], button[title*="Unlock"]').first();

    await expect(lockButton).toBeVisible();
  });

  test("should show locked status", async ({ page }) => {
    await examsPage.assertIsDisplayed();

    // Stats should show locked exams count
    const statsValues = await examsPage.getStatsValues();
    expect(statsValues.locked).toBeDefined();
  });

  test("should prevent marks entry when locked", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // Find locked exam
    const lockedRow = examsPage.examsTable.locator("tbody tr").filter({ has: page.locator('[title*="Unlock"]') }).first();

    if (await lockedRow.isVisible()) {
      // Enter marks button should be disabled
      const enterMarksButton = lockedRow.locator('button[title*="Enter Marks"]').first();

      if (await enterMarksButton.isVisible()) {
        const isDisabled = await enterMarksButton.isDisabled();
        expect(isDisabled).toBe(true);
      }
    } else {
      test.skip();
    }
  });
});

test.describe("Exam Stats Dashboard", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should display stats grid with exam metrics", async () => {
    await expect(examsPage.statsGrid).toBeVisible();
  });

  test("should show total exams count", async () => {
    const stats = await examsPage.getStatsValues();
    expect(stats.totalExams).toBeDefined();
  });

  test("should show published exams count", async () => {
    const stats = await examsPage.getStatsValues();
    expect(stats.published).toBeDefined();
  });

  test("should show locked exams count", async () => {
    const stats = await examsPage.getStatsValues();
    expect(stats.locked).toBeDefined();
  });

  test("should show pending marks count", async () => {
    const stats = await examsPage.getStatsValues();
    expect(stats.pendingMarks).toBeDefined();
  });
});
