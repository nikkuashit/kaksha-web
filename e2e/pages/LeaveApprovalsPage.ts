/**
 * Leave Approvals Page Object Model
 * Encapsulates admin leave approvals page interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class LeaveApprovalsPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly pendingApprovalsTab: Locator;
  readonly approvalHistoryTab: Locator;
  readonly pendingList: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly filterByTypeSelect: Locator;
  readonly filterByDateFrom: Locator;
  readonly filterByDateTo: Locator;
  readonly applyFiltersButton: Locator;
  readonly clearFiltersButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /leave approvals/i });
    this.pendingApprovalsTab = page.getByRole("tab", { name: /pending/i });
    this.approvalHistoryTab = page.getByRole("tab", { name: /history/i });
    this.pendingList = page.locator('[data-testid="pending-approvals-list"]');
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [role="progressbar"]'
    );
    this.emptyState = page.locator(
      '[class*="empty"], [data-testid="empty-state"]'
    );
    this.filterByTypeSelect = page.locator(
      'select[name="leaveType"], [data-testid="leave-type-filter"]'
    );
    this.filterByDateFrom = page.locator(
      'input[name="dateFrom"], [data-testid="date-from-filter"]'
    );
    this.filterByDateTo = page.locator(
      'input[name="dateTo"], [data-testid="date-to-filter"]'
    );
    this.applyFiltersButton = page.getByRole("button", {
      name: /apply filters/i,
    });
    this.clearFiltersButton = page.getByRole("button", {
      name: /clear filters/i,
    });
  }

  /**
   * Navigate to leave approvals page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/leave-approvals");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for page to load
   */
  async waitForLoad(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10000 });
    // Wait for loading to finish
    if (await this.loadingIndicator.isVisible().catch(() => false)) {
      await expect(this.loadingIndicator).not.toBeVisible({ timeout: 30000 });
    }
  }

  /**
   * Switch to a specific tab
   */
  async switchTab(tab: "pending" | "history"): Promise<void> {
    const tabLocator =
      tab === "pending" ? this.pendingApprovalsTab : this.approvalHistoryTab;
    await tabLocator.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Filter by leave type
   */
  async filterByLeaveType(leaveType: string): Promise<void> {
    const selectVisible = await this.filterByTypeSelect
      .isVisible()
      .catch(() => false);
    if (selectVisible) {
      await this.filterByTypeSelect.selectOption(leaveType);
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Filter by date range
   */
  async filterByDateRange(fromDate: string, toDate: string): Promise<void> {
    const fromVisible = await this.filterByDateFrom
      .isVisible()
      .catch(() => false);
    const toVisible = await this.filterByDateTo.isVisible().catch(() => false);

    if (fromVisible && toVisible) {
      await this.filterByDateFrom.fill(fromDate);
      await this.filterByDateTo.fill(toDate);

      const applyVisible = await this.applyFiltersButton
        .isVisible()
        .catch(() => false);
      if (applyVisible) {
        await this.applyFiltersButton.click();
      }
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Clear filters
   */
  async clearFilters(): Promise<void> {
    const clearVisible = await this.clearFiltersButton
      .isVisible()
      .catch(() => false);
    if (clearVisible) {
      await this.clearFiltersButton.click();
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Get leave request row by employee name
   */
  getLeaveRequestRow(employeeName: string): Locator {
    return this.page.locator("tr, [data-testid='leave-request-item']", {
      hasText: employeeName,
    });
  }

  /**
   * Click on a leave request to view details
   */
  async clickLeaveRequest(employeeName: string): Promise<void> {
    const row = this.getLeaveRequestRow(employeeName);
    await row.click();
  }

  /**
   * Click view details button for a specific request
   */
  async clickViewDetails(employeeName: string): Promise<void> {
    const row = this.getLeaveRequestRow(employeeName);
    const viewButton = row.getByRole("button", {
      name: /view|details|view details/i,
    });
    await viewButton.click();
  }

  /**
   * Approve a leave request with comments
   */
  async approveRequest(
    employeeName: string,
    comments?: string
  ): Promise<void> {
    // Open details if not already open
    await this.clickViewDetails(employeeName);

    // Wait for modal/dialog to appear
    const modal = this.page.locator(
      '[role="dialog"], [class*="modal"], [class*="drawer"]'
    );
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Add comments if provided
    if (comments) {
      const commentsInput = this.page.getByLabel(/comments|remarks|notes/i);
      const commentsVisible = await commentsInput
        .isVisible()
        .catch(() => false);
      if (commentsVisible) {
        await commentsInput.fill(comments);
      }
    }

    // Click approve button
    const approveButton = this.page.getByRole("button", {
      name: /approve|approve request/i,
    });
    await approveButton.click();

    // Wait for confirmation or modal to close
    await this.page.waitForTimeout(1000);
  }

  /**
   * Reject a leave request with reason
   */
  async rejectRequest(employeeName: string, reason: string): Promise<void> {
    // Open details if not already open
    await this.clickViewDetails(employeeName);

    // Wait for modal/dialog to appear
    const modal = this.page.locator(
      '[role="dialog"], [class*="modal"], [class*="drawer"]'
    );
    await expect(modal).toBeVisible({ timeout: 5000 });

    // Fill in reason
    const reasonInput = this.page.getByLabel(/reason|comments|remarks/i);
    await reasonInput.fill(reason);

    // Click reject button
    const rejectButton = this.page.getByRole("button", {
      name: /reject|reject request/i,
    });
    await rejectButton.click();

    // Wait for confirmation or modal to close
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get count of pending requests
   */
  async getPendingRequestsCount(): Promise<number> {
    const listVisible = await this.pendingList.isVisible().catch(() => false);
    if (!listVisible) {
      return 0;
    }

    const items = this.page.locator(
      "tr, [data-testid='leave-request-item']"
    );
    return await items.count();
  }

  /**
   * Check if request details modal is visible
   */
  async isDetailsModalVisible(): Promise<boolean> {
    const modal = this.page.locator(
      '[role="dialog"], [class*="modal"], [class*="drawer"]'
    );
    return await modal.isVisible().catch(() => false);
  }

  /**
   * Close details modal
   */
  async closeDetailsModal(): Promise<void> {
    const closeButton = this.page.getByRole("button", {
      name: /close|cancel|dismiss/i,
    });
    const closeVisible = await closeButton.isVisible().catch(() => false);
    if (closeVisible) {
      await closeButton.click();
      await this.page.waitForTimeout(500);
    }
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert empty state is displayed
   */
  async assertEmptyStateDisplayed(): Promise<void> {
    await expect(this.emptyState).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert request exists in list
   */
  async assertRequestExists(employeeName: string): Promise<void> {
    const row = this.getLeaveRequestRow(employeeName);
    await expect(row).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert request does not exist in list
   */
  async assertRequestNotExists(employeeName: string): Promise<void> {
    const row = this.getLeaveRequestRow(employeeName);
    await expect(row).not.toBeVisible({ timeout: 5000 });
  }

  /**
   * Assert approval history is visible
   */
  async assertApprovalHistoryVisible(): Promise<void> {
    const historySection = this.page.locator(
      '[data-testid="approval-history"], [class*="history"]'
    );
    await expect(historySection).toBeVisible({ timeout: 10000 });
  }
}
