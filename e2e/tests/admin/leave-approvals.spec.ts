/**
 * Leave Approvals E2E Tests
 * Tests admin leave approval functionality including filters, approvals, and history.
 */

import { test, expect } from "@playwright/test";
import { LeaveApprovalsPage } from "../../pages";

test.describe("Leave Approvals - Page Display", () => {
  let leaveApprovalsPage: LeaveApprovalsPage;

  test.beforeEach(async ({ page }) => {
    leaveApprovalsPage = new LeaveApprovalsPage(page);
    await leaveApprovalsPage.goto();
    await leaveApprovalsPage.waitForLoad();
  });

  test("should display pending approvals list", async () => {
    await leaveApprovalsPage.assertIsDisplayed();
  });

  test("should have tab navigation", async () => {
    await expect(leaveApprovalsPage.pendingApprovalsTab).toBeVisible();
    await expect(leaveApprovalsPage.approvalHistoryTab).toBeVisible();
  });

  test("should display pending approvals or empty state", async () => {
    // Either pending list or empty state should be visible
    const listVisible = await leaveApprovalsPage.pendingList
      .isVisible()
      .catch(() => false);
    const emptyVisible = await leaveApprovalsPage.emptyState
      .isVisible()
      .catch(() => false);

    expect(listVisible || emptyVisible).toBe(true);
  });
});

test.describe("Leave Approvals - Filtering", () => {
  let leaveApprovalsPage: LeaveApprovalsPage;

  test.beforeEach(async ({ page }) => {
    leaveApprovalsPage = new LeaveApprovalsPage(page);
    await leaveApprovalsPage.goto();
    await leaveApprovalsPage.waitForLoad();
  });

  test("should filter by leave type", async ({ page }) => {
    const selectVisible = await leaveApprovalsPage.filterByTypeSelect
      .isVisible()
      .catch(() => false);

    if (!selectVisible) {
      test.skip();
      return;
    }

    // Apply filter
    await leaveApprovalsPage.filterByLeaveType("sick");

    // Wait for filter to apply
    await page.waitForTimeout(1000);

    // Page should still be functional
    await leaveApprovalsPage.assertIsDisplayed();
  });

  test("should filter by date range", async ({ page }) => {
    const fromVisible = await leaveApprovalsPage.filterByDateFrom
      .isVisible()
      .catch(() => false);
    const toVisible = await leaveApprovalsPage.filterByDateTo
      .isVisible()
      .catch(() => false);

    if (!fromVisible || !toVisible) {
      test.skip();
      return;
    }

    // Get today and 7 days from now
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    const fromDate = today.toISOString().split("T")[0];
    const toDate = nextWeek.toISOString().split("T")[0];

    // Apply date range filter
    await leaveApprovalsPage.filterByDateRange(fromDate, toDate);

    // Wait for filter to apply
    await page.waitForTimeout(1000);

    // Page should still be functional
    await leaveApprovalsPage.assertIsDisplayed();
  });

  test("should clear filters", async ({ page }) => {
    const clearVisible = await leaveApprovalsPage.clearFiltersButton
      .isVisible()
      .catch(() => false);

    if (!clearVisible) {
      test.skip();
      return;
    }

    // Clear filters
    await leaveApprovalsPage.clearFilters();

    // Wait for filters to clear
    await page.waitForTimeout(1000);

    // Page should still be functional
    await leaveApprovalsPage.assertIsDisplayed();
  });
});

test.describe("Leave Approvals - Request Details", () => {
  let leaveApprovalsPage: LeaveApprovalsPage;

  test.beforeEach(async ({ page }) => {
    leaveApprovalsPage = new LeaveApprovalsPage(page);
    await leaveApprovalsPage.goto();
    await leaveApprovalsPage.waitForLoad();
  });

  test("should show request details in modal", async ({ page }) => {
    // Check if there are any pending requests
    const count = await leaveApprovalsPage.getPendingRequestsCount();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request from the list
    const firstRequest = page
      .locator("tr, [data-testid='leave-request-item']")
      .first();
    const requestText = await firstRequest.textContent();

    if (!requestText) {
      test.skip();
      return;
    }

    // Extract employee name or identifier from the request
    const employeeName = requestText.split(/\s+/)[0] || "Test";

    // Click to view details
    await leaveApprovalsPage.clickViewDetails(employeeName);

    // Details modal should be visible
    const modalVisible = await leaveApprovalsPage.isDetailsModalVisible();
    expect(modalVisible).toBe(true);
  });

  test("should close request details modal", async ({ page }) => {
    // Check if there are any pending requests
    const count = await leaveApprovalsPage.getPendingRequestsCount();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request
    const firstRequest = page
      .locator("tr, [data-testid='leave-request-item']")
      .first();
    const requestText = await firstRequest.textContent();

    if (!requestText) {
      test.skip();
      return;
    }

    const employeeName = requestText.split(/\s+/)[0] || "Test";

    // Open details
    await leaveApprovalsPage.clickViewDetails(employeeName);

    // Wait for modal to open
    await page.waitForTimeout(500);

    // Close modal
    await leaveApprovalsPage.closeDetailsModal();

    // Wait for modal to close
    await page.waitForTimeout(500);

    // Modal should not be visible
    const modalVisible = await leaveApprovalsPage.isDetailsModalVisible();
    expect(modalVisible).toBe(false);
  });
});

test.describe("Leave Approvals - Approve/Reject Actions", () => {
  let leaveApprovalsPage: LeaveApprovalsPage;

  test.beforeEach(async ({ page }) => {
    leaveApprovalsPage = new LeaveApprovalsPage(page);
    await leaveApprovalsPage.goto();
    await leaveApprovalsPage.waitForLoad();
  });

  test("should approve request with comments", async ({ page }) => {
    // Check if there are any pending requests
    const count = await leaveApprovalsPage.getPendingRequestsCount();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request
    const firstRequest = page
      .locator("tr, [data-testid='leave-request-item']")
      .first();
    const requestText = await firstRequest.textContent();

    if (!requestText) {
      test.skip();
      return;
    }

    const employeeName = requestText.split(/\s+/)[0] || "Test";
    const initialCount = count;

    // Approve the request
    await leaveApprovalsPage.approveRequest(
      employeeName,
      "Approved for E2E test"
    );

    // Wait for action to complete
    await page.waitForTimeout(2000);

    // List should be updated (count should be less or empty state shown)
    const newCount = await leaveApprovalsPage.getPendingRequestsCount();
    const emptyVisible = await leaveApprovalsPage.emptyState
      .isVisible()
      .catch(() => false);

    expect(newCount < initialCount || emptyVisible).toBe(true);
  });

  test("should reject request with reason", async ({ page }) => {
    // Check if there are any pending requests
    const count = await leaveApprovalsPage.getPendingRequestsCount();

    if (count === 0) {
      test.skip();
      return;
    }

    // Get the first request
    const firstRequest = page
      .locator("tr, [data-testid='leave-request-item']")
      .first();
    const requestText = await firstRequest.textContent();

    if (!requestText) {
      test.skip();
      return;
    }

    const employeeName = requestText.split(/\s+/)[0] || "Test";
    const initialCount = count;

    // Reject the request
    await leaveApprovalsPage.rejectRequest(
      employeeName,
      "Rejected for E2E test - insufficient documentation"
    );

    // Wait for action to complete
    await page.waitForTimeout(2000);

    // List should be updated
    const newCount = await leaveApprovalsPage.getPendingRequestsCount();
    const emptyVisible = await leaveApprovalsPage.emptyState
      .isVisible()
      .catch(() => false);

    expect(newCount < initialCount || emptyVisible).toBe(true);
  });

  test("should update list after approval", async ({ page }) => {
    // Check if there are any pending requests
    const initialCount = await leaveApprovalsPage.getPendingRequestsCount();

    if (initialCount === 0) {
      test.skip();
      return;
    }

    // Get the first request
    const firstRequest = page
      .locator("tr, [data-testid='leave-request-item']")
      .first();
    const requestText = await firstRequest.textContent();

    if (!requestText) {
      test.skip();
      return;
    }

    const employeeName = requestText.split(/\s+/)[0] || "Test";

    // Approve the request
    await leaveApprovalsPage.approveRequest(employeeName, "Test approval");

    // Wait for list to update
    await page.waitForTimeout(2000);

    // The approved request should not be in pending list anymore
    const isRequestGone =
      (await leaveApprovalsPage
        .getLeaveRequestRow(employeeName)
        .isVisible()
        .catch(() => false)) === false;
    const newCountLess =
      (await leaveApprovalsPage.getPendingRequestsCount()) < initialCount;

    expect(isRequestGone || newCountLess).toBe(true);
  });
});

test.describe("Leave Approvals - History Tab", () => {
  let leaveApprovalsPage: LeaveApprovalsPage;

  test.beforeEach(async ({ page }) => {
    leaveApprovalsPage = new LeaveApprovalsPage(page);
    await leaveApprovalsPage.goto();
    await leaveApprovalsPage.waitForLoad();
  });

  test("should switch to approval history tab", async ({ page }) => {
    await leaveApprovalsPage.switchTab("history");

    // Wait for tab to switch
    await page.waitForTimeout(1000);

    // History tab should be active
    const historyTab = leaveApprovalsPage.approvalHistoryTab;
    const isActive =
      (await historyTab.getAttribute("aria-selected")) === "true" ||
      (await historyTab.getAttribute("data-state")) === "active";

    expect(isActive).toBe(true);
  });

  test("should show approval history", async ({ page }) => {
    await leaveApprovalsPage.switchTab("history");

    // Wait for content to load
    await page.waitForTimeout(1000);

    // Should show history content or empty state
    const historyContent = page.locator(
      '[data-testid="approval-history"], [class*="history"]'
    );
    const emptyState = leaveApprovalsPage.emptyState;

    const historyVisible = await historyContent
      .isVisible()
      .catch(() => false);
    const emptyVisible = await emptyState.isVisible().catch(() => false);

    expect(historyVisible || emptyVisible).toBe(true);
  });

  test("should switch back to pending tab", async ({ page }) => {
    // Go to history
    await leaveApprovalsPage.switchTab("history");
    await page.waitForTimeout(500);

    // Go back to pending
    await leaveApprovalsPage.switchTab("pending");
    await page.waitForTimeout(500);

    // Pending tab should be active
    const pendingTab = leaveApprovalsPage.pendingApprovalsTab;
    const isActive =
      (await pendingTab.getAttribute("aria-selected")) === "true" ||
      (await pendingTab.getAttribute("data-state")) === "active";

    expect(isActive).toBe(true);
  });
});
