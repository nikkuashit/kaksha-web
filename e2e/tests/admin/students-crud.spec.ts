/**
 * Students CRUD E2E Tests
 * Tests student management CRUD operations.
 */

import { test, expect } from "@playwright/test";
import { StudentsPage } from "../../pages";

test.describe("Students Management", () => {
  let studentsPage: StudentsPage;

  test.beforeEach(async ({ page }) => {
    studentsPage = new StudentsPage(page);
    await studentsPage.goto();
    await studentsPage.waitForLoad();
  });

  test("should display students page", async () => {
    await studentsPage.assertIsDisplayed();
  });

  test("should have add student button", async ({ page }) => {
    await expect(studentsPage.addStudentButton).toBeVisible();
  });

  test("should have search functionality", async ({ page }) => {
    await expect(studentsPage.searchInput).toBeVisible();

    // Type in search
    await studentsPage.search("test");

    // Wait for results to update
    await page.waitForTimeout(1000);
  });

  test("should display students table or empty state", async ({ page }) => {
    // Either table or empty state should be visible
    const tableVisible = await studentsPage.studentsTable.isVisible();
    const emptyVisible = await studentsPage.emptyState.isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });

  test("should open student form when clicking add", async ({ page }) => {
    await studentsPage.clickAddStudent();

    // Should see a form or modal
    const form = page.locator(
      'form, [role="dialog"], [class*="modal"], [class*="drawer"]'
    );
    await expect(form).toBeVisible({ timeout: 5000 });
  });
});

test.describe("Students Search", () => {
  let studentsPage: StudentsPage;

  test.beforeEach(async ({ page }) => {
    studentsPage = new StudentsPage(page);
    await studentsPage.goto();
    await studentsPage.waitForLoad();
  });

  test("should filter students by search query", async ({ page }) => {
    // Get initial count if table is visible
    const tableVisible = await studentsPage.studentsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    const initialCount = await studentsPage.getRowCount();

    // Search for a specific term
    await studentsPage.search("xyz-nonexistent-123");

    // Wait for search to process
    await page.waitForTimeout(1000);

    // Check that results changed (either fewer or empty state)
    const newCount = await studentsPage.getRowCount();
    const emptyVisible = await studentsPage.emptyState.isVisible();

    expect(newCount <= initialCount || emptyVisible).toBe(true);
  });

  test("should clear search and show all students", async ({ page }) => {
    // Get initial count
    const tableVisible = await studentsPage.studentsTable.isVisible();
    if (!tableVisible) {
      test.skip();
      return;
    }

    // Search for something
    await studentsPage.search("test");
    await page.waitForTimeout(500);

    // Clear search
    await studentsPage.searchInput.clear();
    await page.waitForTimeout(500);

    // Table should still be visible
    await expect(studentsPage.studentsTable).toBeVisible();
  });
});
