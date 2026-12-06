/**
 * Staff (teacher) role E2E tests.
 * Runs in the "staff" Playwright project as the seeded e2e_staff user
 * (storage state e2e/.auth/staff.json). See e2e/README.md for setup.
 */

import { test, expect } from "@playwright/test";
import { StaffHomePage } from "../../pages";

test.describe("Staff role", () => {
  test("lands on the staff home after login", async ({ page }) => {
    // The login itself (landing in /staff) is asserted in global-setup's staff
    // login; here the stored session must open the staff home without a bounce.
    const home = new StaffHomePage(page);
    await home.goto();
    await expect(page).toHaveURL(/\/staff\/?$/);
    await home.waitForLoad();
  });

  test("sees only staff navigation, no admin links", async ({ page }) => {
    const home = new StaffHomePage(page);
    await home.goto();
    await home.waitForLoad();

    await expect(home.navLink("/staff")).toBeVisible();
    await expect(home.navLink("/staff/classes")).toBeVisible();
    await expect(home.navLink("/staff/leave")).toBeVisible();
    await expect(home.adminLinks).toHaveCount(0);
  });

  test("is kept out of /admin pages", async ({ page }) => {
    await page.goto("/admin");
    const home = new StaffHomePage(page);

    // Either redirected away, or shown the access-denied screen; never the admin shell
    await expect
      .poll(
        async () =>
          !/\/admin(\/|$)/.test(new URL(page.url()).pathname) ||
          (await home.accessDenied.isVisible().catch(() => false)),
        { timeout: 15000 }
      )
      .toBe(true);
    await expect(home.adminLinks).toHaveCount(0);
  });
});
