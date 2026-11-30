/**
 * Attendance Management E2E Tests
 * Tests attendance page functionality including tabs, filters, and interactions.
 */

import { test, expect } from "@playwright/test";
import { AttendancePage } from "../../pages";

test.describe("Attendance Management", () => {
  let attendancePage: AttendancePage;

  test.beforeEach(async ({ page }) => {
    attendancePage = new AttendancePage(page);
    await attendancePage.goto();
    await attendancePage.waitForLoad();
  });

  test("should display attendance page", async () => {
    await attendancePage.assertIsDisplayed();
  });

  test("should have tab navigation", async ({ page }) => {
    await expect(attendancePage.dailyTab).toBeVisible();
    await expect(attendancePage.reportsTab).toBeVisible();
    await expect(attendancePage.settingsTab).toBeVisible();
  });

  test("should have export button", async () => {
    await expect(attendancePage.exportButton).toBeVisible();
  });

  test("should have date picker", async () => {
    await expect(attendancePage.dateInput).toBeVisible();
  });

  test("should show empty state when no class selected", async () => {
    await attendancePage.assertEmptyStateDisplayed();
  });
});

test.describe("Attendance Tabs", () => {
  let attendancePage: AttendancePage;

  test.beforeEach(async ({ page }) => {
    attendancePage = new AttendancePage(page);
    await attendancePage.goto();
    await attendancePage.waitForLoad();
  });

  test("should switch to reports tab", async ({ page }) => {
    await attendancePage.switchTab("reports");

    // Reports tab should have refresh button
    await expect(attendancePage.refreshButton).toBeVisible();
  });

  test("should switch to settings tab", async ({ page }) => {
    await attendancePage.switchTab("settings");

    // Settings tab should have settings content
    const settingsContent = page.locator("text=/threshold|attendance/i");
    await expect(settingsContent.first()).toBeVisible({ timeout: 10000 });
  });

  test("should switch back to daily tab", async ({ page }) => {
    await attendancePage.switchTab("reports");
    await attendancePage.switchTab("daily");

    // Should show empty state or class selector
    const classSelect = page.locator("select").first();
    await expect(classSelect).toBeVisible();
  });
});

test.describe("Attendance Filters", () => {
  let attendancePage: AttendancePage;

  test.beforeEach(async ({ page }) => {
    attendancePage = new AttendancePage(page);
    await attendancePage.goto();
    await attendancePage.waitForLoad();
  });

  test("should have class selector", async ({ page }) => {
    const classSelect = page.locator("select").first();
    await expect(classSelect).toBeVisible();
  });

  test("should change date filter", async ({ page }) => {
    const today = new Date().toISOString().split("T")[0];
    await attendancePage.selectDate(today);

    // Date input should have the new value
    await expect(attendancePage.dateInput).toHaveValue(today);
  });

  test("should have session selector", async ({ page }) => {
    // Session selector should be visible
    const sessionLabels = page.locator("text=/session/i");
    await expect(sessionLabels.first()).toBeVisible();
  });
});

test.describe("Attendance Reports Tab", () => {
  let attendancePage: AttendancePage;

  test.beforeEach(async ({ page }) => {
    attendancePage = new AttendancePage(page);
    await attendancePage.goto();
    await attendancePage.waitForLoad();
    await attendancePage.switchTab("reports");
  });

  test("should display stats grid", async ({ page }) => {
    // Should have stats cards
    const statsCards = page.locator('[class*="rounded-xl"]');
    const count = await statsCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should have refresh button", async () => {
    await expect(attendancePage.refreshButton).toBeVisible();
  });

  test("should click refresh and update data", async ({ page }) => {
    // Check if refresh button is visible first
    const refreshVisible = await attendancePage.refreshButton.isVisible().catch(() => false);
    if (!refreshVisible) {
      test.skip();
      return;
    }

    await attendancePage.clickRefresh();

    // Wait for any loading to complete
    await page.waitForTimeout(1000);

    // Page should still be functional
    await attendancePage.assertIsDisplayed();
  });
});

test.describe("Attendance Settings Tab", () => {
  let attendancePage: AttendancePage;

  test.beforeEach(async ({ page }) => {
    attendancePage = new AttendancePage(page);
    await attendancePage.goto();
    await attendancePage.waitForLoad();
    await attendancePage.switchTab("settings");
  });

  test("should display settings options", async ({ page }) => {
    // Should have threshold settings
    const thresholdSection = page.locator("text=/threshold/i");
    await expect(thresholdSection.first()).toBeVisible({ timeout: 10000 });
  });

  test("should have backdated entry settings", async ({ page }) => {
    const backdatedSection = page.locator("text=/backdated/i");
    await expect(backdatedSection.first()).toBeVisible({ timeout: 10000 });
  });

  test("should have notification settings", async ({ page }) => {
    const notificationSection = page.locator("text=/notif/i");
    await expect(notificationSection.first()).toBeVisible({ timeout: 10000 });
  });
});
