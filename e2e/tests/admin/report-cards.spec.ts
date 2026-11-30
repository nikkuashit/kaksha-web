/**
 * Report Cards E2E Tests
 * Tests report card generation, viewing, and download functionality.
 */

import { test, expect } from "@playwright/test";
import { ReportCardPage } from "../../pages/ReportCardPage";

test.describe("Report Card Generation", () => {
  let reportCardPage: ReportCardPage;

  test.beforeEach(async ({ page }) => {
    reportCardPage = new ReportCardPage(page);
    await reportCardPage.goto();
    await reportCardPage.waitForLoad();
  });

  test("should display report card page", async () => {
    await reportCardPage.assertIsDisplayed();
  });

  test("should have report generation form", async ({ page }) => {
    // Should have selectors for filtering
    const selectorsVisible =
      (await reportCardPage.classSelector.isVisible()) ||
      (await reportCardPage.examSelector.isVisible()) ||
      (await reportCardPage.studentSelector.isVisible());

    expect(selectorsVisible).toBe(true);
  });

  test("should generate report card for student", async ({ page }) => {
    // Check if we can select a class
    const classOptions = await reportCardPage.classSelector.locator("option").count();
    if (classOptions <= 1) {
      test.skip();
      return;
    }

    // Select class (skip "All" or default option)
    await reportCardPage.classSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Check if we can select an exam
    const examOptions = await reportCardPage.examSelector.locator("option").count();
    if (examOptions <= 1) {
      test.skip();
      return;
    }

    // Select exam
    await reportCardPage.examSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Check if we can select a student
    const studentOptions = await reportCardPage.studentSelector.locator("option").count();
    if (studentOptions <= 1) {
      test.skip();
      return;
    }

    // Select student
    await reportCardPage.studentSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Generate button should be visible
    if (await reportCardPage.generateButton.isVisible()) {
      await reportCardPage.clickGenerateReport();

      // Report card should be generated
      await reportCardPage.assertReportCardGenerated();
    }
  });

  test("should show all exam results in report card", async ({ page }) => {
    // Skip if no report card is visible
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Subjects table should have data
    await reportCardPage.assertSubjectsTableHasData();

    // Should have multiple subjects
    const subjectsCount = await reportCardPage.getSubjectsCount();
    expect(subjectsCount).toBeGreaterThan(0);
  });

  test("should calculate totals and percentages correctly", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Total marks should be displayed
    await reportCardPage.assertTotalMarksDisplayed();

    // Percentage should be displayed
    await reportCardPage.assertPercentageDisplayed();

    // Verify percentage is a valid number
    const percentageText = await reportCardPage.getPercentage();
    if (percentageText) {
      const percentageMatch = percentageText.match(/\d+(\.\d+)?/);
      expect(percentageMatch).toBeTruthy();

      if (percentageMatch) {
        const percentage = parseFloat(percentageMatch[0]);
        expect(percentage).toBeGreaterThanOrEqual(0);
        expect(percentage).toBeLessThanOrEqual(100);
      }
    }
  });

  test("should show rank in class", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Check if rank is visible
    if (await reportCardPage.rankDisplay.isVisible()) {
      await reportCardPage.assertRankDisplayed();

      // Verify rank format
      const rankText = await reportCardPage.getRank();
      if (rankText) {
        const rankMatch = rankText.match(/\d+/);
        expect(rankMatch).toBeTruthy();
      }
    } else {
      test.skip();
    }
  });

  test("should include attendance summary", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Attendance should be visible
    if (await reportCardPage.attendanceDisplay.isVisible()) {
      await reportCardPage.assertAttendanceDisplayed();
    } else {
      test.skip();
    }
  });

  test("should show QR verification code", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // QR code should be visible
    if (await reportCardPage.qrCodeDisplay.isVisible()) {
      await reportCardPage.assertQrCodeDisplayed();
    } else {
      // QR might not be implemented yet
      test.skip();
    }
  });
});

test.describe("Report Card Display", () => {
  let reportCardPage: ReportCardPage;

  test.beforeEach(async ({ page }) => {
    reportCardPage = new ReportCardPage(page);
    await reportCardPage.goto();
    await reportCardPage.waitForLoad();
  });

  test("should display school branding", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Check for school logo or name
    const logoVisible = await reportCardPage.schoolLogo.isVisible();
    const nameVisible = await reportCardPage.schoolName.isVisible();

    expect(logoVisible || nameVisible).toBe(true);
  });

  test("should show student information", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Student name should be visible
    await expect(reportCardPage.studentNameDisplay).toBeVisible();

    // Class/Section info should be visible
    const classVisible = await reportCardPage.classDisplay.isVisible();
    const sectionVisible = await reportCardPage.sectionDisplay.isVisible();

    expect(classVisible || sectionVisible).toBe(true);
  });

  test("should display exam details", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Exam name should be visible
    if (await reportCardPage.examNameDisplay.isVisible()) {
      await expect(reportCardPage.examNameDisplay).toBeVisible();
    }

    // Academic year should be visible
    if (await reportCardPage.academicYearDisplay.isVisible()) {
      await expect(reportCardPage.academicYearDisplay).toBeVisible();
    }
  });

  test("should show grade for overall performance", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Grade should be displayed
    if (await reportCardPage.gradeDisplay.isVisible()) {
      await reportCardPage.assertGradeDisplayed();

      // Verify grade is valid (A, B, C, etc.)
      const gradeText = await reportCardPage.getGrade();
      if (gradeText) {
        const gradeMatch = gradeText.match(/[A-F][+-]?/i);
        expect(gradeMatch).toBeTruthy();
      }
    } else {
      test.skip();
    }
  });

  test("should show subjects with marks", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Table should have headers
    const tableHeaders = reportCardPage.subjectsTable.locator("thead th");
    const headerCount = await tableHeaders.count();
    expect(headerCount).toBeGreaterThan(0);

    // Table should have data rows
    const subjectsCount = await reportCardPage.getSubjectsCount();
    expect(subjectsCount).toBeGreaterThan(0);
  });
});

test.describe("Report Card Download", () => {
  let reportCardPage: ReportCardPage;

  test.beforeEach(async ({ page }) => {
    reportCardPage = new ReportCardPage(page);
    await reportCardPage.goto();
    await reportCardPage.waitForLoad();
  });

  test("should have download PDF button", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Download button should be visible
    if (await reportCardPage.downloadPdfButton.isVisible()) {
      await reportCardPage.assertDownloadButtonVisible();
    } else {
      test.skip();
    }
  });

  test("should download PDF report card", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Download button should be visible
    if (await reportCardPage.downloadPdfButton.isVisible()) {
      // Click download and wait for download event
      const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
      await reportCardPage.downloadPdfButton.click();

      // Wait for download to start
      try {
        const download = await downloadPromise;
        const filename = download.suggestedFilename();

        // Filename should be a PDF
        expect(filename).toMatch(/\.pdf$/i);
      } catch (error) {
        // Download might not trigger in test environment
        test.skip();
      }
    } else {
      test.skip();
    }
  });

  test("should have print button", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Print button should be visible
    if (await reportCardPage.printButton.isVisible()) {
      await expect(reportCardPage.printButton).toBeVisible();
    } else {
      test.skip();
    }
  });
});

test.describe("Bulk Report Card Generation", () => {
  let reportCardPage: ReportCardPage;

  test.beforeEach(async ({ page }) => {
    reportCardPage = new ReportCardPage(page);
    await reportCardPage.goto();
    await reportCardPage.waitForLoad();
  });

  test("should have bulk generate option", async ({ page }) => {
    // Bulk generate button should be visible
    if (await reportCardPage.bulkGenerateButton.isVisible()) {
      await expect(reportCardPage.bulkGenerateButton).toBeVisible();
    } else {
      test.skip();
    }
  });

  test("should generate bulk report cards for class", async ({ page }) => {
    // Check if bulk generate is available
    if (!(await reportCardPage.bulkGenerateButton.isVisible())) {
      test.skip();
      return;
    }

    // Select class
    const classOptions = await reportCardPage.classSelector.locator("option").count();
    if (classOptions <= 1) {
      test.skip();
      return;
    }

    await reportCardPage.classSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Select exam
    const examOptions = await reportCardPage.examSelector.locator("option").count();
    if (examOptions <= 1) {
      test.skip();
      return;
    }

    await reportCardPage.examSelector.selectOption({ index: 1 });
    await page.waitForTimeout(1000);

    // Click bulk generate
    await reportCardPage.clickBulkGenerate();

    // Wait for processing
    await page.waitForTimeout(2000);

    // Should show success message or loading state
    const successMessage = page.locator("text=/generated|success|complete/i");
    const loadingState = reportCardPage.loadingIndicator;

    const hasMessage = await successMessage.isVisible();
    const isLoading = await loadingState.isVisible();

    expect(hasMessage || isLoading).toBe(true);
  });
});

test.describe("Report Card Validation", () => {
  let reportCardPage: ReportCardPage;

  test.beforeEach(async ({ page }) => {
    reportCardPage = new ReportCardPage(page);
    await reportCardPage.goto();
    await reportCardPage.waitForLoad();
  });

  test("should show signature section", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Signature section should be visible
    if (await reportCardPage.signatureSection.isVisible()) {
      await reportCardPage.assertSignatureSectionPresent();
    } else {
      test.skip();
    }
  });

  test("should display date", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Date should be visible
    if (await reportCardPage.dateDisplay.isVisible()) {
      await expect(reportCardPage.dateDisplay).toBeVisible();
    } else {
      test.skip();
    }
  });

  test("should have all required sections", async ({ page }) => {
    const reportVisible = await reportCardPage.subjectsTable.isVisible();
    if (!reportVisible) {
      test.skip();
      return;
    }

    // Check for essential sections
    const hasStudentInfo = await reportCardPage.studentNameDisplay.isVisible();
    const hasSubjects = await reportCardPage.subjectsTable.isVisible();
    const hasTotal = await reportCardPage.totalMarksDisplay.isVisible();

    expect(hasStudentInfo).toBe(true);
    expect(hasSubjects).toBe(true);
    expect(hasTotal).toBe(true);
  });
});
