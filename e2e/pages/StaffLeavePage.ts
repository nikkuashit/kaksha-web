/**
 * Staff Leave Page Object Model
 * Encapsulates staff leave management page interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class StaffLeavePage {
  readonly page: Page;
  readonly heading: Locator;
  readonly applyLeaveTab: Locator;
  readonly myLeavesTab: Locator;
  readonly leaveBalanceTab: Locator;
  readonly applyLeaveButton: Locator;
  readonly loadingIndicator: Locator;
  readonly emptyState: Locator;
  readonly leaveRequestsList: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", {
      name: /leave|my leaves|leave management/i,
    });
    this.applyLeaveTab = page.getByRole("tab", {
      name: /apply leave|new request/i,
    });
    this.myLeavesTab = page.getByRole("tab", {
      name: /my leaves|leave history/i,
    });
    this.leaveBalanceTab = page.getByRole("tab", {
      name: /balance|leave balance/i,
    });
    this.applyLeaveButton = page.getByRole("button", {
      name: /apply leave|new leave|request leave/i,
    });
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [role="progressbar"]'
    );
    this.emptyState = page.locator(
      '[class*="empty"], [data-testid="empty-state"]'
    );
    this.leaveRequestsList = page.locator('[data-testid="leave-requests-list"]');
  }

  /**
   * Navigate to staff leave page
   */
  async goto(): Promise<void> {
    await this.page.goto("/staff/leave");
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
  async switchTab(tab: "apply" | "my-leaves" | "balance"): Promise<void> {
    let tabLocator: Locator;
    switch (tab) {
      case "apply":
        tabLocator = this.applyLeaveTab;
        break;
      case "my-leaves":
        tabLocator = this.myLeavesTab;
        break;
      case "balance":
        tabLocator = this.leaveBalanceTab;
        break;
    }
    await tabLocator.click();
    await this.page.waitForTimeout(500);
  }

  /**
   * Click apply leave button to open form
   */
  async clickApplyLeave(): Promise<void> {
    await this.applyLeaveButton.click();
  }

  /**
   * Fill leave application form
   */
  async fillLeaveForm(data: {
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
    halfDay?: boolean;
  }): Promise<void> {
    // Select leave type
    const leaveTypeSelect = this.page.locator(
      'select[name="leaveType"], [data-testid="leave-type-select"]'
    );
    const leaveTypeVisible = await leaveTypeSelect
      .isVisible()
      .catch(() => false);
    if (leaveTypeVisible) {
      await leaveTypeSelect.selectOption(data.leaveType);
    }

    // Fill start date
    const startDateInput = this.page.locator(
      'input[name="startDate"], [data-testid="start-date-input"]'
    );
    await startDateInput.fill(data.startDate);

    // Fill end date
    const endDateInput = this.page.locator(
      'input[name="endDate"], [data-testid="end-date-input"]'
    );
    await endDateInput.fill(data.endDate);

    // Fill reason
    const reasonInput = this.page.locator(
      'textarea[name="reason"], input[name="reason"], [data-testid="reason-input"]'
    );
    await reasonInput.fill(data.reason);

    // Toggle half day if needed
    if (data.halfDay) {
      const halfDayCheckbox = this.page.locator(
        'input[type="checkbox"][name="halfDay"], [data-testid="half-day-checkbox"]'
      );
      const checkboxVisible = await halfDayCheckbox
        .isVisible()
        .catch(() => false);
      if (checkboxVisible) {
        await halfDayCheckbox.check();
      }
    }
  }

  /**
   * Submit leave application form
   */
  async submitLeaveForm(): Promise<void> {
    const submitButton = this.page.getByRole("button", {
      name: /submit|apply|request/i,
    });
    await submitButton.click();

    // Wait for submission to complete
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get leave balance for a specific type
   */
  async getLeaveBalance(leaveType: string): Promise<string | null> {
    const balanceCard = this.page.locator(
      `[data-testid="balance-card-${leaveType}"], .balance-card:has-text("${leaveType}")`
    );
    const cardVisible = await balanceCard.isVisible().catch(() => false);
    if (!cardVisible) {
      return null;
    }

    const balanceText = await balanceCard.textContent();
    return balanceText;
  }

  /**
   * Get leave request row by date range
   */
  getLeaveRequestRow(startDate: string): Locator {
    return this.page.locator("tr, [data-testid='leave-request-item']", {
      hasText: startDate,
    });
  }

  /**
   * Click on a leave request to view details
   */
  async clickLeaveRequest(startDate: string): Promise<void> {
    const row = this.getLeaveRequestRow(startDate);
    await row.click();
  }

  /**
   * Cancel own pending leave request
   */
  async cancelLeaveRequest(startDate: string): Promise<void> {
    const row = this.getLeaveRequestRow(startDate);
    const cancelButton = row.getByRole("button", { name: /cancel/i });
    await cancelButton.click();

    // Confirm cancellation if dialog appears
    const confirmButton = this.page.getByRole("button", {
      name: /confirm|yes|cancel request/i,
    });
    const confirmVisible = await confirmButton.isVisible().catch(() => false);
    if (confirmVisible) {
      await confirmButton.click();
    }

    await this.page.waitForTimeout(1000);
  }

  /**
   * View leave request details
   */
  async viewLeaveDetails(startDate: string): Promise<void> {
    const row = this.getLeaveRequestRow(startDate);
    const viewButton = row.getByRole("button", {
      name: /view|details|view details/i,
    });
    const viewVisible = await viewButton.isVisible().catch(() => false);
    if (viewVisible) {
      await viewButton.click();
    } else {
      // Click the row if no explicit view button
      await row.click();
    }

    // Wait for details modal to appear
    await this.page.waitForTimeout(500);
  }

  /**
   * Get leave request status
   */
  async getLeaveRequestStatus(startDate: string): Promise<string | null> {
    const row = this.getLeaveRequestRow(startDate);
    const statusBadge = row.locator(
      '[class*="badge"], [class*="status"], [data-testid="status"]'
    );
    const badgeVisible = await statusBadge.isVisible().catch(() => false);
    if (!badgeVisible) {
      return null;
    }

    return await statusBadge.textContent();
  }

  /**
   * Check if cancel button is visible for a request
   */
  async canCancelRequest(startDate: string): Promise<boolean> {
    const row = this.getLeaveRequestRow(startDate);
    const cancelButton = row.getByRole("button", { name: /cancel/i });
    return await cancelButton.isVisible().catch(() => false);
  }

  /**
   * Check if approval chain is visible in details view
   */
  async isApprovalChainVisible(): Promise<boolean> {
    const approvalChain = this.page.locator(
      '[data-testid="approval-chain"], [class*="approval-chain"], [class*="approval-flow"]'
    );
    return await approvalChain.isVisible().catch(() => false);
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
   * Get form validation error
   */
  async getFormError(fieldName?: string): Promise<string | null> {
    let errorLocator: Locator;

    if (fieldName) {
      // Find error message for specific field
      errorLocator = this.page.locator(
        `[name="${fieldName}"] ~ [class*="error"], [data-testid="${fieldName}-error"]`
      );
    } else {
      // Find any error message
      errorLocator = this.page.locator('[class*="error"], [role="alert"]');
    }

    const errorVisible = await errorLocator.isVisible().catch(() => false);
    if (!errorVisible) {
      return null;
    }

    return await errorLocator.first().textContent();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert leave form is visible
   */
  async assertLeaveFormVisible(): Promise<void> {
    const form = this.page.locator(
      'form, [role="dialog"], [class*="modal"], [data-testid="leave-form"]'
    );
    await expect(form).toBeVisible({ timeout: 5000 });
  }

  /**
   * Assert leave balance is displayed
   */
  async assertLeaveBalanceDisplayed(): Promise<void> {
    const balanceCards = this.page.locator(
      '[data-testid*="balance-card"], [class*="balance-card"]'
    );
    await expect(balanceCards.first()).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert leave request exists with status
   */
  async assertLeaveRequestExists(
    startDate: string,
    status?: string
  ): Promise<void> {
    const row = this.getLeaveRequestRow(startDate);
    await expect(row).toBeVisible({ timeout: 10000 });

    if (status) {
      const statusBadge = row.locator(
        '[class*="badge"], [class*="status"], [data-testid="status"]'
      );
      await expect(statusBadge).toContainText(status, { ignoreCase: true });
    }
  }

  /**
   * Assert leave request does not exist
   */
  async assertLeaveRequestNotExists(startDate: string): Promise<void> {
    const row = this.getLeaveRequestRow(startDate);
    await expect(row).not.toBeVisible({ timeout: 5000 });
  }

  /**
   * Assert form validation error is shown
   */
  async assertFormError(fieldName?: string): Promise<void> {
    let errorLocator: Locator;

    if (fieldName) {
      errorLocator = this.page.locator(
        `[name="${fieldName}"] ~ [class*="error"], [data-testid="${fieldName}-error"]`
      );
    } else {
      errorLocator = this.page.locator('[class*="error"], [role="alert"]');
    }

    await expect(errorLocator.first()).toBeVisible({ timeout: 5000 });
  }
}
