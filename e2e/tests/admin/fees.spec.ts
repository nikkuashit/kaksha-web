/**
 * Fees Management E2E Tests
 * Tests fee management functionality including tabs, CRUD, and reports.
 */

import { test, expect } from "@playwright/test";
import { FeesPage } from "../../pages";

test.describe("Fees Management", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
  });

  test("should display fees page", async () => {
    await feesPage.assertIsDisplayed();
  });

  test("should have tab navigation", async () => {
    await expect(feesPage.structuresTab).toBeVisible();
    await expect(feesPage.categoriesTab).toBeVisible();
    await expect(feesPage.discountsTab).toBeVisible();
  });

  test("should display stats grid", async ({ page }) => {
    // Should have stats cards
    const statsCards = page.locator('[class*="rounded-xl"]');
    const count = await statsCards.count();
    expect(count).toBeGreaterThan(0);
  });
});

test.describe("Fee Structures Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("structures");
  });

  test("should display fee structures tab", async ({ page }) => {
    // Should show structures content
    const structuresContent = page.locator("text=/fee structure/i");
    await expect(structuresContent.first()).toBeVisible();
  });

  test("should have add button", async ({ page }) => {
    const addButton = page.getByRole("button", { name: /add|create|new/i });
    await expect(addButton).toBeVisible();
  });

  test("should display table or empty state", async ({ page }) => {
    const tableVisible = await feesPage.dataTable.isVisible();
    const emptyVisible = await page.locator("text=/no.*found|no fee structures/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });
});

test.describe("Fee Categories Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("categories");
  });

  test("should display categories tab", async ({ page }) => {
    // Should show categories content
    const categoriesHeader = page.locator("text=/categories/i");
    await expect(categoriesHeader.first()).toBeVisible();
  });

  test("should have add category button", async ({ page }) => {
    const addButton = page.getByRole("button", { name: /add|create|new/i });
    await expect(addButton).toBeVisible();
  });

  test("should display categories table or empty state", async ({ page }) => {
    const tableVisible = await feesPage.dataTable.isVisible();
    const emptyVisible = await page.locator("text=/no.*categories|no.*found/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });
});

test.describe("Fee Discounts Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("discounts");
  });

  test("should display discounts tab", async ({ page }) => {
    // Should show discounts content
    const discountsHeader = page.locator("text=/discount/i");
    await expect(discountsHeader.first()).toBeVisible();
  });

  test("should have add discount button", async ({ page }) => {
    const addButton = page.getByRole("button", { name: /add|create|new/i });
    await expect(addButton).toBeVisible();
  });

  test("should display discounts table or empty state", async ({ page }) => {
    const tableVisible = await feesPage.dataTable.isVisible();
    const emptyVisible = await page.locator("text=/no.*discount|no.*found/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });
});

test.describe("Student Fees Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("studentFees");
  });

  test("should display student fees tab", async ({ page }) => {
    // Should show student fees content
    const studentFeesHeader = page.locator("text=/student.*fee|assigned/i");
    await expect(studentFeesHeader.first()).toBeVisible();
  });

  test("should have filters", async ({ page }) => {
    // Should have filter elements
    const filters = page.locator("select, input");
    const count = await filters.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should display student fees table or empty state", async ({ page }) => {
    const tableVisible = await feesPage.dataTable.isVisible();
    const emptyVisible = await page.locator("text=/no.*found|no student fees/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });
});

test.describe("Payments Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("payments");
  });

  test("should display payments tab", async ({ page }) => {
    // Should show payments content
    const paymentsHeader = page.locator("text=/payment/i");
    await expect(paymentsHeader.first()).toBeVisible();
  });

  test("should have date filters", async ({ page }) => {
    // Should have date inputs
    const dateInputs = page.locator('input[type="date"]');
    const count = await dateInputs.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should display payments table or empty state", async ({ page }) => {
    const tableVisible = await feesPage.dataTable.isVisible();
    const emptyVisible = await page.locator("text=/no.*payment|no.*found/i").isVisible();

    expect(tableVisible || emptyVisible).toBe(true);
  });
});

test.describe("Reports Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("reports");
  });

  test("should display reports tab", async ({ page }) => {
    // Should show reports content
    const reportsContent = page.locator("text=/collection|summary|report/i");
    await expect(reportsContent.first()).toBeVisible();
  });

  test("should display collection summary stats", async ({ page }) => {
    // Should have stats for collection
    const statsCards = page.locator('[class*="rounded-xl"]');
    const count = await statsCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should display fee collection data", async ({ page }) => {
    // Should have collection data or loading
    const collectionData = page.locator("text=/₹|collected|outstanding|total/i");
    const loading = page.locator('[class*="animate-spin"]');

    const dataVisible = await collectionData.first().isVisible();
    const loadingVisible = await loading.isVisible();

    expect(dataVisible || loadingVisible).toBe(true);
  });
});

test.describe("Fee Modal Interactions", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
  });

  test("should open structure modal when clicking add", async ({ page }) => {
    await feesPage.switchTab("structures");

    const addButton = page.getByRole("button", { name: /add|create|new/i });
    if (await addButton.isVisible()) {
      await addButton.click();

      // Modal should be visible
      const modal = page.locator('[role="dialog"], [class*="modal"], [class*="fixed inset-0"]');
      await expect(modal).toBeVisible({ timeout: 5000 });
    }
  });

  test("should open category modal when clicking add", async ({ page }) => {
    await feesPage.switchTab("categories");

    const addButton = page.getByRole("button", { name: /add|create|new/i });
    if (await addButton.isVisible()) {
      await addButton.click();

      // Modal should be visible
      const modal = page.locator('[role="dialog"], [class*="modal"], [class*="fixed inset-0"]');
      await expect(modal).toBeVisible({ timeout: 5000 });
    }
  });
});

test.describe("Fee Table Actions", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
  });

  test("should have action buttons in structure table rows", async ({ page }) => {
    await feesPage.switchTab("structures");

    const tableVisible = await feesPage.dataTable.isVisible();
    const rowCount = tableVisible ? await feesPage.getRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First row should have action buttons
    const firstRow = feesPage.dataTable.locator("tbody tr").first();
    const actionButtons = firstRow.locator("button");
    const buttonCount = await actionButtons.count();

    expect(buttonCount).toBeGreaterThanOrEqual(1);
  });

  test("should have action buttons in category table rows", async ({ page }) => {
    await feesPage.switchTab("categories");

    const tableVisible = await feesPage.dataTable.isVisible();
    const rowCount = tableVisible ? await feesPage.getRowCount() : 0;

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First row should have action buttons
    const firstRow = feesPage.dataTable.locator("tbody tr").first();
    const actionButtons = firstRow.locator("button");
    const buttonCount = await actionButtons.count();

    expect(buttonCount).toBeGreaterThanOrEqual(1);
  });
});
