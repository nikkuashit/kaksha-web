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
    // Wait for content to load
    await page.waitForTimeout(1000);
    // Table should always be visible (even with empty state message inside)
    const tableVisible = await feesPage.dataTable.isVisible();

    // Table should be visible (empty state is shown inside the table)
    expect(tableVisible).toBe(true);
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
    // Wait for content to load
    await page.waitForTimeout(1000);
    // Table should always be visible (even with empty state message inside)
    const tableVisible = await feesPage.dataTable.isVisible();

    expect(tableVisible).toBe(true);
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
    // Wait for content to load
    await page.waitForTimeout(1000);
    // Table should always be visible (even with empty state message inside)
    const tableVisible = await feesPage.dataTable.isVisible();

    expect(tableVisible).toBe(true);
  });
});

test.describe("Collection Tab", () => {
  let feesPage: FeesPage;

  test.beforeEach(async ({ page }) => {
    feesPage = new FeesPage(page);
    await feesPage.goto();
    await feesPage.waitForLoad();
    await feesPage.switchTab("collection");
  });

  test("should display collection tab", async ({ page }) => {
    // Should show collection content - student/fee/balance headers in table
    const collectionContent = page.locator("text=/student|balance|collect/i");
    await expect(collectionContent.first()).toBeVisible();
  });

  test("should have filters", async ({ page }) => {
    // Should have filter elements (search, academic year, grade, status)
    const filters = page.locator("select, input");
    const count = await filters.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should display collection table or empty state", async ({ page }) => {
    // Wait for content to load
    await page.waitForTimeout(1000);
    // Table should always be visible (even with empty state message inside)
    const tableVisible = await feesPage.dataTable.isVisible();

    expect(tableVisible).toBe(true);
  });
});

// Note: Payments are handled within the Collection tab via "Collect" buttons
// Skipping separate Payments Tab tests as UI doesn't have a dedicated payments tab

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
    // Wait for data to load
    await page.waitForTimeout(1500);

    // Should have collection data, loading, or select message
    const collectionData = page.locator("text=/₹|collected|outstanding|total|expected/i");
    const loading = page.locator('[class*="animate-spin"]');
    const selectMessage = page.locator("text=/select.*academic.*year|loading/i");

    const dataVisible = await collectionData.first().isVisible().catch(() => false);
    const loadingVisible = await loading.isVisible().catch(() => false);
    const selectVisible = await selectMessage.first().isVisible().catch(() => false);

    expect(dataVisible || loadingVisible || selectVisible).toBe(true);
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

  test("should have action buttons in structure table rows when data exists", async ({ page }) => {
    await feesPage.switchTab("structures");

    // Wait for content to load
    await page.waitForTimeout(1500);

    // Check if there's actual data (not empty state)
    const emptyMessage = page.locator("text=/no fee structures found/i");
    const hasEmptyState = await emptyMessage.isVisible().catch(() => false);

    if (hasEmptyState) {
      // Skip test if no data - this is expected behavior
      test.skip();
      return;
    }

    // Get rows excluding empty state row
    const dataRows = feesPage.dataTable.locator("tbody tr").filter({
      hasNot: page.locator("text=/no.*found/i")
    });
    const rowCount = await dataRows.count();

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First data row should have action buttons
    const firstRow = dataRows.first();
    const actionButtons = firstRow.locator("button");
    const buttonCount = await actionButtons.count();

    expect(buttonCount).toBeGreaterThanOrEqual(1);
  });

  test("should have action buttons in category table rows when data exists", async ({ page }) => {
    await feesPage.switchTab("categories");

    // Wait for content to load
    await page.waitForTimeout(1500);

    // Check if there's actual data (not empty state)
    const emptyMessage = page.locator("text=/no categories found/i");
    const hasEmptyState = await emptyMessage.isVisible().catch(() => false);

    if (hasEmptyState) {
      // Skip test if no data - this is expected behavior
      test.skip();
      return;
    }

    // Get rows excluding empty state row
    const dataRows = feesPage.dataTable.locator("tbody tr").filter({
      hasNot: page.locator("text=/no.*found/i")
    });
    const rowCount = await dataRows.count();

    if (rowCount === 0) {
      test.skip();
      return;
    }

    // First data row should have action buttons
    const firstRow = dataRows.first();
    const actionButtons = firstRow.locator("button");
    const buttonCount = await actionButtons.count();

    expect(buttonCount).toBeGreaterThanOrEqual(1);
  });
});
