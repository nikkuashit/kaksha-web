/**
 * Report Card Page Object Model
 * Encapsulates report card viewing and generation interactions.
 */

import { Page, Locator, expect } from "@playwright/test";

export class ReportCardPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly studentNameDisplay: Locator;
  readonly classDisplay: Locator;
  readonly sectionDisplay: Locator;
  readonly rollNumberDisplay: Locator;
  readonly academicYearDisplay: Locator;
  readonly examNameDisplay: Locator;
  readonly subjectsTable: Locator;
  readonly totalMarksDisplay: Locator;
  readonly percentageDisplay: Locator;
  readonly gradeDisplay: Locator;
  readonly rankDisplay: Locator;
  readonly attendanceDisplay: Locator;
  readonly remarksDisplay: Locator;
  readonly downloadPdfButton: Locator;
  readonly printButton: Locator;
  readonly qrCodeDisplay: Locator;
  readonly schoolLogo: Locator;
  readonly schoolName: Locator;
  readonly signatureSection: Locator;
  readonly dateDisplay: Locator;
  readonly loadingIndicator: Locator;
  readonly generateButton: Locator;
  readonly bulkGenerateButton: Locator;
  readonly classSelector: Locator;
  readonly sectionSelector: Locator;
  readonly examSelector: Locator;
  readonly studentSelector: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: /report card|progress report/i });
    this.studentNameDisplay = page.locator('[class*="student-name"], [data-testid="student-name"]').first();
    this.classDisplay = page.locator("text=/class:|grade:/i").first();
    this.sectionDisplay = page.locator("text=/section:/i").first();
    this.rollNumberDisplay = page.locator("text=/roll no|roll number:/i").first();
    this.academicYearDisplay = page.locator("text=/academic year:/i").first();
    this.examNameDisplay = page.locator("text=/exam:|examination:/i").first();
    this.subjectsTable = page.getByRole("table").first();
    this.totalMarksDisplay = page.locator("text=/total|grand total:/i").first();
    this.percentageDisplay = page.locator("text=/percentage|%/i").first();
    this.gradeDisplay = page.locator("text=/grade:|overall grade:/i").first();
    this.rankDisplay = page.locator("text=/rank:|position:/i").first();
    this.attendanceDisplay = page.locator("text=/attendance/i").first();
    this.remarksDisplay = page.locator("text=/remarks|comments:/i").first();
    this.downloadPdfButton = page.getByRole("button", { name: /download|export pdf|save pdf/i });
    this.printButton = page.getByRole("button", { name: /print/i });
    this.qrCodeDisplay = page.locator('[class*="qr"], canvas, svg').filter({ has: page.locator('text=/qr|verify/i') });
    this.schoolLogo = page.locator('img[alt*="logo"], img[alt*="school"]').first();
    this.schoolName = page.locator("text=/school|institution/i").first();
    this.signatureSection = page.locator("text=/signature|principal|teacher/i").first();
    this.dateDisplay = page.locator("text=/date:/i").first();
    this.loadingIndicator = page.locator(
      '[class*="loading"], [class*="spinner"], [class*="animate-spin"]'
    );
    this.generateButton = page.getByRole("button", { name: /generate report|create report/i });
    this.bulkGenerateButton = page.getByRole("button", { name: /bulk generate|generate all/i });
    this.classSelector = page.locator("select").filter({ hasText: /class|grade/i });
    this.sectionSelector = page.locator("select").filter({ hasText: /section/i });
    this.examSelector = page.locator("select").filter({ hasText: /exam/i });
    this.studentSelector = page.locator("select").filter({ hasText: /student/i });
  }

  /**
   * Navigate to report card page
   */
  async goto(): Promise<void> {
    await this.page.goto("/admin/report-cards");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Navigate to specific report card
   */
  async gotoReportCard(studentId: string, examId: string): Promise<void> {
    await this.page.goto(`/admin/report-cards/${studentId}/${examId}`);
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * Wait for page to load
   */
  async waitForLoad(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10000 });
    // Wait for loading to finish
    const loadingVisible = await this.loadingIndicator.isVisible();
    if (loadingVisible) {
      await expect(this.loadingIndicator).not.toBeVisible({ timeout: 30000 });
    }
  }

  /**
   * Select class for report generation
   */
  async selectClass(className: string): Promise<void> {
    await this.classSelector.selectOption({ label: className });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Select section
   */
  async selectSection(sectionName: string): Promise<void> {
    await this.sectionSelector.selectOption({ label: sectionName });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Select exam
   */
  async selectExam(examName: string): Promise<void> {
    await this.examSelector.selectOption({ label: examName });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Select student
   */
  async selectStudent(studentName: string): Promise<void> {
    await this.studentSelector.selectOption({ label: studentName });
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click generate report button
   */
  async clickGenerateReport(): Promise<void> {
    await this.generateButton.click();
    await this.page.waitForTimeout(2000);
  }

  /**
   * Click bulk generate button
   */
  async clickBulkGenerate(): Promise<void> {
    await this.bulkGenerateButton.click();
    await this.page.waitForTimeout(2000);
  }

  /**
   * Download PDF report card
   */
  async downloadPdf(): Promise<void> {
    const downloadPromise = this.page.waitForEvent("download");
    await this.downloadPdfButton.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
  }

  /**
   * Print report card
   */
  async printReportCard(): Promise<void> {
    await this.printButton.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Get student name from report card
   */
  async getStudentName(): Promise<string | null> {
    return await this.studentNameDisplay.textContent();
  }

  /**
   * Get class and section
   */
  async getClassSection(): Promise<{ class: string | null; section: string | null }> {
    return {
      class: await this.classDisplay.textContent(),
      section: await this.sectionDisplay.textContent(),
    };
  }

  /**
   * Get total marks
   */
  async getTotalMarks(): Promise<string | null> {
    return await this.totalMarksDisplay.textContent();
  }

  /**
   * Get percentage
   */
  async getPercentage(): Promise<string | null> {
    return await this.percentageDisplay.textContent();
  }

  /**
   * Get grade
   */
  async getGrade(): Promise<string | null> {
    return await this.gradeDisplay.textContent();
  }

  /**
   * Get rank
   */
  async getRank(): Promise<string | null> {
    return await this.rankDisplay.textContent();
  }

  /**
   * Get subject marks
   */
  async getSubjectMarks(subjectName: string): Promise<string | null> {
    const row = this.subjectsTable.locator("tr", { hasText: subjectName });
    const marksCell = row.locator("td").nth(1);
    return await marksCell.textContent();
  }

  /**
   * Get number of subjects
   */
  async getSubjectsCount(): Promise<number> {
    const rows = this.subjectsTable.locator("tbody tr");
    return await rows.count();
  }

  /**
   * Assert page is displayed
   */
  async assertIsDisplayed(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  /**
   * Assert report card is generated
   */
  async assertReportCardGenerated(): Promise<void> {
    await expect(this.studentNameDisplay).toBeVisible({ timeout: 10000 });
    await expect(this.subjectsTable).toBeVisible();
  }

  /**
   * Assert student details are correct
   */
  async assertStudentDetails(expectedName: string): Promise<void> {
    const name = await this.getStudentName();
    expect(name).toContain(expectedName);
  }

  /**
   * Assert total marks are displayed
   */
  async assertTotalMarksDisplayed(): Promise<void> {
    await expect(this.totalMarksDisplay).toBeVisible();
  }

  /**
   * Assert percentage is displayed
   */
  async assertPercentageDisplayed(): Promise<void> {
    await expect(this.percentageDisplay).toBeVisible();
  }

  /**
   * Assert grade is displayed
   */
  async assertGradeDisplayed(): Promise<void> {
    await expect(this.gradeDisplay).toBeVisible();
  }

  /**
   * Assert rank is displayed
   */
  async assertRankDisplayed(): Promise<void> {
    await expect(this.rankDisplay).toBeVisible();
  }

  /**
   * Assert attendance is displayed
   */
  async assertAttendanceDisplayed(): Promise<void> {
    await expect(this.attendanceDisplay).toBeVisible();
  }

  /**
   * Assert QR code is displayed
   */
  async assertQrCodeDisplayed(): Promise<void> {
    await expect(this.qrCodeDisplay).toBeVisible({ timeout: 10000 });
  }

  /**
   * Assert school branding is present
   */
  async assertSchoolBrandingPresent(): Promise<void> {
    await expect(this.schoolLogo).toBeVisible();
    await expect(this.schoolName).toBeVisible();
  }

  /**
   * Assert signature section is present
   */
  async assertSignatureSectionPresent(): Promise<void> {
    await expect(this.signatureSection).toBeVisible();
  }

  /**
   * Assert subjects table has data
   */
  async assertSubjectsTableHasData(): Promise<void> {
    const count = await this.getSubjectsCount();
    expect(count).toBeGreaterThan(0);
  }

  /**
   * Assert download button is visible
   */
  async assertDownloadButtonVisible(): Promise<void> {
    await expect(this.downloadPdfButton).toBeVisible();
  }
}
