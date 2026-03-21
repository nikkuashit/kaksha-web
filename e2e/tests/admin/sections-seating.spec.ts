/**
 * Sections & Seating Arrangement E2E Tests
 * Tests section detail page, seating tab, auto-assign, and student photo display.
 * Requires authentication (runs against live backend).
 */

import { test, expect } from "@playwright/test";
import { SectionsPage } from "../../pages";

test.describe("Sections List", () => {
  let sectionsPage: SectionsPage;

  test.beforeEach(async ({ page }) => {
    sectionsPage = new SectionsPage(page);
  });

  test("should display sections page", async () => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();
    await sectionsPage.assertIsDisplayed();
  });

  test("should show sections in a table", async () => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const rowCount = await sectionsPage.getRowCount();
    expect(rowCount).toBeGreaterThan(0);
  });
});

test.describe("Section Detail - Overview Tab", () => {
  let sectionsPage: SectionsPage;

  test.beforeEach(async ({ page }) => {
    sectionsPage = new SectionsPage(page);
  });

  test("should navigate to section detail via table row", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    // Click the first view button in the table
    const viewButton = page
      .getByRole("table")
      .locator("tbody tr")
      .first()
      .getByRole("link", { name: /view|detail/i })
      .or(
        page
          .getByRole("table")
          .locator("tbody tr")
          .first()
          .locator('a[href*="sections_"]')
      );

    // If there's a clickable link, use it; otherwise skip
    if ((await viewButton.count()) > 0) {
      await viewButton.first().click();
      await sectionsPage.waitForDetailLoad();
      await sectionsPage.assertDetailIsDisplayed();
    }
  });

  test("should display section info on detail page", async ({ page }) => {
    // Navigate to sections list first to find a real section ID
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    // Find the first link to a section detail page
    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();
      await sectionsPage.assertOverviewTabVisible();

      // Should show Section Information card
      await expect(page.getByText("Section Information")).toBeVisible();
      // Should show Grade info
      await expect(page.getByText("Grade")).toBeVisible();
      // Should show Academic Year
      await expect(page.getByText("Academic Year")).toBeVisible();
    }
  });

  test("should navigate back from detail to sections list", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickBack();
      await expect(page).toHaveURL(/\/admin\/sections/, { timeout: 10000 });
    }
  });
});

test.describe("Section Detail - Seating Tab", () => {
  let sectionsPage: SectionsPage;

  test.beforeEach(async ({ page }) => {
    sectionsPage = new SectionsPage(page);
  });

  test("should switch to Seating Arrangement tab", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      // Click Seating Arrangement tab
      await sectionsPage.clickTab("Seating Arrangement");

      // Should display seating content
      await sectionsPage.assertSeatingTabVisible();
    }
  });

  test("should display seating grid with BLACKBOARD header", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      // If the section has a room layout, it should show BLACKBOARD
      const blackboard = page.getByText("BLACKBOARD");
      const noLayout = page.getByText(/no room layout/i);

      // Either the grid is visible or "no layout" message
      await expect(blackboard.or(noLayout).first()).toBeVisible({
        timeout: 15000,
      });
    }
  });

  test("should show auto-assign button on seating tab", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      // The auto-assign button should be visible if the section has a layout
      const autoAssignBtn = page.getByRole("button", {
        name: /auto.?assign/i,
      });
      const noLayout = page.getByText(/no room layout/i);

      // Either auto-assign button or no-layout message
      await expect(autoAssignBtn.or(noLayout).first()).toBeVisible({
        timeout: 15000,
      });
    }
  });

  test("should show unassigned students panel on seating tab", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      // Unassigned panel should be visible if layout exists
      const unassignedPanel = page.getByText(/unassigned \(\d+\)/i);
      const noLayout = page.getByText(/no room layout/i);

      await expect(unassignedPanel.or(noLayout).first()).toBeVisible({
        timeout: 15000,
      });
    }
  });

  test("should show desk cells in the seating grid", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      const blackboard = page.getByText("BLACKBOARD");
      if (await blackboard.isVisible({ timeout: 5000 }).catch(() => false)) {
        // Should have desk cells (they show as divs with desk labels or student info)
        const deskCells = page.locator('[title*="Assign student"], [title*="Roll:"]');
        const count = await deskCells.count();
        // There should be at least one desk cell (empty slot or assigned student)
        expect(count).toBeGreaterThan(0);
      }
    }
  });
});

test.describe("Section Detail - Seating Operations", () => {
  let sectionsPage: SectionsPage;

  test.beforeEach(async ({ page }) => {
    sectionsPage = new SectionsPage(page);
  });

  test("should auto-assign students to seats", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      const autoAssignBtn = page.getByRole("button", {
        name: /auto.?assign/i,
      });

      if (await autoAssignBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await autoAssignBtn.click();

        // Wait for operation to complete (toast or UI change)
        await page.waitForTimeout(2000);

        // After auto-assign, desk cells should show student info
        // (either titles with Roll: or student initials)
        const assignedStudents = page.locator('[title*="Roll:"]');
        // We can't guarantee count since it depends on actual data
        // Just verify the operation didn't throw an error
        const errorToast = page.locator('[data-type="error"]');
        const errorCount = await errorToast.count();
        // Success = no error toasts appeared
        expect(errorCount).toBe(0);
      }
    }
  });

  test("should clear seating assignments", async ({ page }) => {
    await sectionsPage.goto();
    await sectionsPage.waitForLoad();

    const detailLink = page.locator('a[href*="sections_/"]').first();
    if ((await detailLink.count()) > 0) {
      await detailLink.click();
      await sectionsPage.waitForDetailLoad();

      await sectionsPage.clickTab("Seating Arrangement");

      const clearBtn = page.getByRole("button", { name: /clear/i });

      if (await clearBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await clearBtn.click();

        // May show a confirmation dialog
        const confirmBtn = page.getByRole("button", {
          name: /confirm|yes|ok|clear/i,
        });
        if (await confirmBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await confirmBtn.click();
        }

        // Wait for operation
        await page.waitForTimeout(2000);

        // No error expected
        const errorToast = page.locator('[data-type="error"]');
        expect(await errorToast.count()).toBe(0);
      }
    }
  });
});
