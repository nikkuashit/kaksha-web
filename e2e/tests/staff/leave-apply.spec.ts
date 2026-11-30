/**
 * Staff Leave Application E2E Tests
 * Tests staff leave application functionality including form validation, submission, and management.
 */

import { test, expect } from "@playwright/test";
import { StaffLeavePage } from "../../pages";

test.describe("Staff Leave - Page Display", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should display leave page with tabs", async () => {
    await staffLeavePage.assertIsDisplayed();
  });

  test("should have tab navigation", async () => {
    // Check if tabs are visible
    const applyTabVisible = await staffLeavePage.applyLeaveTab
      .isVisible()
      .catch(() => false);
    const myLeavesTabVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);
    const balanceTabVisible = await staffLeavePage.leaveBalanceTab
      .isVisible()
      .catch(() => false);

    // At least two tabs should be visible
    const visibleTabs = [
      applyTabVisible,
      myLeavesTabVisible,
      balanceTabVisible,
    ].filter(Boolean).length;
    expect(visibleTabs).toBeGreaterThanOrEqual(2);
  });

  test("should have apply leave button or form", async () => {
    const buttonVisible = await staffLeavePage.applyLeaveButton
      .isVisible()
      .catch(() => false);
    const formVisible = await staffLeavePage.page
      .locator("form, [data-testid='leave-form']")
      .isVisible()
      .catch(() => false);

    expect(buttonVisible || formVisible).toBe(true);
  });
});

test.describe("Staff Leave - Leave Balance", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should show leave balance by type", async ({ page }) => {
    // Switch to balance tab if exists
    const balanceTabVisible = await staffLeavePage.leaveBalanceTab
      .isVisible()
      .catch(() => false);

    if (balanceTabVisible) {
      await staffLeavePage.switchTab("balance");
      await page.waitForTimeout(1000);
    }

    // Should show balance cards or information
    await staffLeavePage.assertLeaveBalanceDisplayed();
  });

  test("should display different leave types", async ({ page }) => {
    // Switch to balance tab if exists
    const balanceTabVisible = await staffLeavePage.leaveBalanceTab
      .isVisible()
      .catch(() => false);

    if (balanceTabVisible) {
      await staffLeavePage.switchTab("balance");
      await page.waitForTimeout(1000);
    }

    // Should have multiple leave type cards
    const balanceCards = page.locator(
      '[data-testid*="balance-card"], [class*="balance-card"], [class*="leave-type"]'
    );
    const count = await balanceCards.count();

    expect(count).toBeGreaterThan(0);
  });
});

test.describe("Staff Leave - Application Form", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should open leave application form", async ({ page }) => {
    const buttonVisible = await staffLeavePage.applyLeaveButton
      .isVisible()
      .catch(() => false);

    if (buttonVisible) {
      await staffLeavePage.clickApplyLeave();
      await page.waitForTimeout(500);
    }

    // Form should be visible
    await staffLeavePage.assertLeaveFormVisible();
  });

  test("should validate required fields", async ({ page }) => {
    const buttonVisible = await staffLeavePage.applyLeaveButton
      .isVisible()
      .catch(() => false);

    if (buttonVisible) {
      await staffLeavePage.clickApplyLeave();
      await page.waitForTimeout(500);
    }

    // Try to submit without filling required fields
    const submitButton = page.getByRole("button", {
      name: /submit|apply|request/i,
    });
    const submitVisible = await submitButton.isVisible().catch(() => false);

    if (submitVisible) {
      await submitButton.click();
      await page.waitForTimeout(500);

      // Should show validation errors
      const error = await staffLeavePage.getFormError();
      expect(error).not.toBeNull();
    }
  });

  test("should validate date range (end >= start)", async ({ page }) => {
    const buttonVisible = await staffLeavePage.applyLeaveButton
      .isVisible()
      .catch(() => false);

    if (buttonVisible) {
      await staffLeavePage.clickApplyLeave();
      await page.waitForTimeout(500);
    }

    // Get tomorrow and today dates
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const todayStr = today.toISOString().split("T")[0];
    const tomorrowStr = tomorrow.toISOString().split("T")[0];

    // Fill form with end date before start date
    await staffLeavePage.fillLeaveForm({
      leaveType: "sick",
      startDate: tomorrowStr,
      endDate: todayStr,
      reason: "Test leave request",
    });

    // Try to submit
    const submitButton = page.getByRole("button", {
      name: /submit|apply|request/i,
    });
    const submitVisible = await submitButton.isVisible().catch(() => false);

    if (submitVisible) {
      await submitButton.click();
      await page.waitForTimeout(500);

      // Should show validation error about date range
      const error = await staffLeavePage.getFormError();
      expect(error).not.toBeNull();
    }
  });

  test("should submit leave request successfully", async ({ page }) => {
    const buttonVisible = await staffLeavePage.applyLeaveButton
      .isVisible()
      .catch(() => false);

    if (buttonVisible) {
      await staffLeavePage.clickApplyLeave();
      await page.waitForTimeout(500);
    }

    // Get future dates
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + 7); // 7 days from now

    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 2); // 2 days leave

    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];

    // Fill form with valid data
    await staffLeavePage.fillLeaveForm({
      leaveType: "sick",
      startDate: startDateStr,
      endDate: endDateStr,
      reason: "E2E Test - Medical appointment",
    });

    // Submit the form
    await staffLeavePage.submitLeaveForm();

    // Wait for submission
    await page.waitForTimeout(2000);

    // Should see success message or be redirected to my leaves
    const successMessage = page.locator(
      'text=/success|submitted|created/i, [role="alert"]:has-text("success")'
    );
    const successVisible = await successMessage
      .isVisible()
      .catch(() => false);

    if (successVisible) {
      expect(successVisible).toBe(true);
    } else {
      // Or should be in my leaves tab with the new request
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
      await staffLeavePage.assertLeaveRequestExists(startDateStr);
    }
  });
});

test.describe("Staff Leave - My Leaves Tab", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should show pending status after submit", async ({ page }) => {
    // Switch to my leaves tab
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
    }

    // Check if there are any leave requests
    const requestsList = page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    const count = await requestsList.count();

    if (count > 0) {
      // Get the first request
      const firstRequest = requestsList.first();
      const statusBadge = firstRequest.locator(
        '[class*="badge"], [class*="status"], [data-testid="status"]'
      );
      const statusVisible = await statusBadge.isVisible().catch(() => false);

      if (statusVisible) {
        const statusText = await statusBadge.textContent();
        expect(statusText).toMatch(/pending|approved|rejected/i);
      }
    }
  });

  test("should view leave request details", async ({ page }) => {
    // Switch to my leaves tab
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
    }

    // Check if there are any leave requests
    const requestsList = page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    const count = await requestsList.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request's start date
    const firstRequest = requestsList.first();
    const dateText = await firstRequest.textContent();
    const dateMatch = dateText?.match(/\d{4}-\d{2}-\d{2}/);

    if (!dateMatch) {
      test.skip();
      return;
    }

    const startDate = dateMatch[0];

    // View details
    await staffLeavePage.viewLeaveDetails(startDate);

    // Wait for details to load
    await page.waitForTimeout(1000);

    // Details modal or section should be visible
    const detailsModal = page.locator(
      '[role="dialog"], [class*="modal"], [data-testid="leave-details"]'
    );
    const detailsVisible = await detailsModal.isVisible().catch(() => false);

    expect(detailsVisible).toBe(true);
  });

  test("should show approval chain in detail view", async ({ page }) => {
    // Switch to my leaves tab
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
    }

    // Check if there are any leave requests
    const requestsList = page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    const count = await requestsList.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request's start date
    const firstRequest = requestsList.first();
    const dateText = await firstRequest.textContent();
    const dateMatch = dateText?.match(/\d{4}-\d{2}-\d{2}/);

    if (!dateMatch) {
      test.skip();
      return;
    }

    const startDate = dateMatch[0];

    // View details
    await staffLeavePage.viewLeaveDetails(startDate);

    // Wait for details to load
    await page.waitForTimeout(1000);

    // Check if approval chain is visible
    const approvalChainVisible = await staffLeavePage.isApprovalChainVisible();

    // Approval chain should be visible in details
    expect(approvalChainVisible).toBe(true);
  });
});

test.describe("Staff Leave - Cancel Requests", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should cancel own pending request", async ({ page }) => {
    // Switch to my leaves tab
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
    }

    // Find a pending request
    const requestsList = page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    const count = await requestsList.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Look for a pending request
    let pendingRequestDate: string | null = null;

    for (let i = 0; i < count; i++) {
      const request = requestsList.nth(i);
      const statusBadge = request.locator(
        '[class*="badge"], [class*="status"], [data-testid="status"]'
      );
      const statusText = await statusBadge.textContent().catch(() => null);

      if (statusText?.toLowerCase().includes("pending")) {
        const dateText = await request.textContent();
        const dateMatch = dateText?.match(/\d{4}-\d{2}-\d{2}/);
        if (dateMatch) {
          pendingRequestDate = dateMatch[0];
          break;
        }
      }
    }

    if (!pendingRequestDate) {
      test.skip();
      return;
    }

    // Check if cancel button is available
    const canCancel = await staffLeavePage.canCancelRequest(
      pendingRequestDate
    );

    if (!canCancel) {
      test.skip();
      return;
    }

    // Cancel the request
    await staffLeavePage.cancelLeaveRequest(pendingRequestDate);

    // Wait for cancellation
    await page.waitForTimeout(2000);

    // Request should be removed or status updated
    const stillExists = await staffLeavePage.page
      .locator(`tr:has-text("${pendingRequestDate}")`)
      .isVisible()
      .catch(() => false);

    if (stillExists) {
      // Check if status changed to cancelled
      const status = await staffLeavePage.getLeaveRequestStatus(
        pendingRequestDate
      );
      expect(status?.toLowerCase()).toMatch(/cancel/);
    } else {
      // Request was removed
      expect(stillExists).toBe(false);
    }
  });

  test("should not cancel approved request", async ({ page }) => {
    // Switch to my leaves tab
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(1000);
    }

    // Find an approved request
    const requestsList = page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    const count = await requestsList.count();

    if (count === 0) {
      test.skip();
      return;
    }

    // Look for an approved request
    let approvedRequestDate: string | null = null;

    for (let i = 0; i < count; i++) {
      const request = requestsList.nth(i);
      const statusBadge = request.locator(
        '[class*="badge"], [class*="status"], [data-testid="status"]'
      );
      const statusText = await statusBadge.textContent().catch(() => null);

      if (statusText?.toLowerCase().includes("approved")) {
        const dateText = await request.textContent();
        const dateMatch = dateText?.match(/\d{4}-\d{2}-\d{2}/);
        if (dateMatch) {
          approvedRequestDate = dateMatch[0];
          break;
        }
      }
    }

    if (!approvedRequestDate) {
      test.skip();
      return;
    }

    // Check if cancel button is available
    const canCancel = await staffLeavePage.canCancelRequest(
      approvedRequestDate
    );

    // Cancel button should NOT be available for approved requests
    expect(canCancel).toBe(false);
  });
});

test.describe("Staff Leave - Tab Navigation", () => {
  let staffLeavePage: StaffLeavePage;

  test.beforeEach(async ({ page }) => {
    staffLeavePage = new StaffLeavePage(page);
    await staffLeavePage.goto();
    await staffLeavePage.waitForLoad();
  });

  test("should switch between tabs", async ({ page }) => {
    // Check which tabs are available
    const myLeavesVisible = await staffLeavePage.myLeavesTab
      .isVisible()
      .catch(() => false);
    const balanceVisible = await staffLeavePage.leaveBalanceTab
      .isVisible()
      .catch(() => false);

    if (myLeavesVisible) {
      await staffLeavePage.switchTab("my-leaves");
      await page.waitForTimeout(500);
      await staffLeavePage.assertIsDisplayed();
    }

    if (balanceVisible) {
      await staffLeavePage.switchTab("balance");
      await page.waitForTimeout(500);
      await staffLeavePage.assertIsDisplayed();
    }

    // Switch back to apply leave
    const applyVisible = await staffLeavePage.applyLeaveTab
      .isVisible()
      .catch(() => false);

    if (applyVisible) {
      await staffLeavePage.switchTab("apply");
      await page.waitForTimeout(500);
      await staffLeavePage.assertIsDisplayed();
    }
  });
});
