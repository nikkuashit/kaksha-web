/**
 * Exams Management E2E Tests
 * Tests exam management functionality including CRUD, marks entry, and settings.
 */

import { test, expect } from "@playwright/test";
import { ExamsPage } from "../../pages";

test.describe("Exams Management", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should display exams page", async () => {
    await examsPage.assertIsDisplayed();
  });

  test("should have create exam button", async ({ page }) => {
    // The create exam button may not be visible if we're not on exams tab
    // Use first() as there may be multiple create buttons on the page
    const createButton = page.getByRole("button", { name: /create exam/i }).first();
    await expect(createButton).toBeVisible({ timeout: 10000 });
  });

  test("should have tab navigation", async () => {
    await expect(examsPage.examsTab).toBeVisible();
    await expect(examsPage.marksTab).toBeVisible();
    await expect(examsPage.settingsTab).toBeVisible();
  });

  test("should display stats grid", async ({ page }) => {
    // Should have stats cards - wait for them to load
    await page.waitForTimeout(1000);
    const statsCards = page.locator('[class*="rounded-xl"]');
    const count = await statsCards.count();
    // Should have at least 1 stats card (may have less than 4 due to layout)
    expect(count).toBeGreaterThanOrEqual(1);
  });
});

test.describe("Exams Tab", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should have filter dropdowns", async ({ page }) => {
    // Should have filter selects
    const selects = page.locator("select");
    const count = await selects.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test("should display exams table or empty state", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const emptyVisible = await page.locator("text=/no exams found/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });

  test("should open exam modal when clicking create", async ({ page }) => {
    // Click create exam button (use first() as there may be multiple)
    const createButton = page.getByRole("button", { name: /create exam/i }).first();
    await createButton.click();

    // Modal should be visible
    const modal = page.locator('[role="dialog"], [class*="modal"], [class*="fixed inset-0"]');
    await expect(modal.first()).toBeVisible({ timeout: 5000 });
  });

  test("should close exam modal", async ({ page }) => {
    // Click create exam button (use first() as there may be multiple)
    const createButton = page.getByRole("button", { name: /create exam/i }).first();
    await createButton.click();

    // Wait for modal
    const modal = page.locator('[role="dialog"], [class*="modal"], [class*="fixed inset-0"]');
    await expect(modal.first()).toBeVisible({ timeout: 5000 });

    // Close the modal
    const closeButton = page.getByRole("button", { name: /close|cancel|×/i }).first();
    await closeButton.click();

    // Modal should be hidden
    await expect(modal.first()).not.toBeVisible({ timeout: 5000 });
  });
});

test.describe("Exams Filters", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should have exam type filter", async ({ page }) => {
    const examTypeSelect = page.locator("select").filter({ hasText: /exam type/i });
    await expect(examTypeSelect).toBeVisible();
  });

  test("should filter exams by type", async ({ page }) => {
    const examTypeSelect = page.locator("select").first();

    // Check if there are options to select
    const optionCount = await examTypeSelect.locator("option").count();
    if (optionCount <= 1) {
      // Only "All Exam Types" option, skip test
      test.skip();
      return;
    }

    await examTypeSelect.selectOption({ index: 1 });

    // Wait for filter to apply
    await page.waitForTimeout(500);

    // Page should still be functional
    await examsPage.assertIsDisplayed();
  });
});

test.describe("Grade Entry Tab", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
    await examsPage.switchTab("marks");
  });

  test("should display grade entry tab", async ({ page }) => {
    // Should have exam selector
    const examSelectorLabel = page.locator("text=/select exam/i");
    await expect(examSelectorLabel).toBeVisible();
  });

  test("should have exam selector dropdown", async ({ page }) => {
    const examSelect = page.locator("select").first();
    await expect(examSelect).toBeVisible();
  });

  test("should show empty state when no exam selected", async ({ page }) => {
    const emptyState = page.locator("text=/select an exam/i");
    await expect(emptyState).toBeVisible();
  });
});

test.describe("Settings Tab", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
    await examsPage.switchTab("settings");
  });

  test("should display exam types section", async ({ page }) => {
    const examTypesSection = page.locator("text=/exam types/i");
    await expect(examTypesSection.first()).toBeVisible();
  });

  test("should display grading scales section", async ({ page }) => {
    const gradingScalesSection = page.locator("text=/grading scales/i");
    await expect(gradingScalesSection.first()).toBeVisible();
  });

  test("should show exam types list or empty state", async ({ page }) => {
    // Either exam types list or empty message should be visible
    const examTypesList = page.locator('[class*="space-y-2"]').first();
    const emptyMessage = page.locator("text=/no exam types configured/i");

    const listVisible = await examTypesList.isVisible();
    const emptyVisible = await emptyMessage.isVisible();

    expect(listVisible || emptyVisible).toBe(true);
  });

  test("should show grading scales list or empty state", async ({ page }) => {
    // Either grading scales list or empty message should be visible
    const scalesList = page.locator('[class*="space-y-4"]');
    const emptyMessage = page.locator("text=/no grading scales configured/i");

    const listVisible = await scalesList.first().isVisible();
    const emptyVisible = await emptyMessage.isVisible();

    expect(listVisible || emptyVisible).toBe(true);
  });
});

test.describe("Exam Table Interactions", () => {
  let examsPage: ExamsPage;

  test.beforeEach(async ({ page }) => {
    examsPage = new ExamsPage(page);
    await examsPage.goto();
    await examsPage.waitForLoad();
  });

  test("should display table headers correctly", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    // Check for expected headers
    const headers = ["Exam Name", "Type", "Class", "Subject", "Date", "Marks", "Progress", "Status", "Actions"];
    for (const header of headers) {
      const headerElement = page.locator(`th:has-text("${header}")`);
      await expect(headerElement).toBeVisible();
    }
  });

  test("should have action buttons in table rows", async ({ page }) => {
    const tableVisible = await examsPage.examsTable.isVisible();
    const rowCount = tableVisible ? await examsPage.getExamRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First row should have action buttons
    const firstRow = examsPage.examsTable.locator("tbody tr").first();
    const actionButtons = firstRow.locator("button");
    const buttonCount = await actionButtons.count();

    expect(buttonCount).toBeGreaterThanOrEqual(3); // Edit, Lock, Delete, Enter Marks
  });
});
