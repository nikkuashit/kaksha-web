/**
 * MSW API request handlers for tests.
 * These handlers mock the backend API responses.
 */

import { http, HttpResponse } from "msw";

// API base URL without /api suffix (matches VITE_API_BASE_URL)
const API_URL = "http://localhost:8000";

// Mock data
const mockUser = {
  pk: 1,
  username: "testuser",
  email: "test@example.com",
  first_name: "Test",
  last_name: "User",
  is_staff: false,
  is_superuser: false,
  is_active: true,
};

const mockAdminUser = {
  pk: 2,
  username: "admin",
  email: "admin@example.com",
  first_name: "Admin",
  last_name: "User",
  is_staff: true,
  is_superuser: true,
  is_active: true,
  role: "super_admin",
};

const mockAcademicYear = {
  id: "ay-2025-26",
  name: "2025-26",
  start_date: "2025-04-01",
  end_date: "2026-03-31",
  status: "active",
  is_current: true,
  is_active: true,
};

const mockNavigationMenus = [
  {
    id: "nav-1",
    title: "Home",
    slug: "home",
    href: "/",
    menu_type: "page",
    display_order: 1,
    is_active: true,
    show_in_navigation: true,
    children: [],
  },
  {
    id: "nav-2",
    title: "About",
    slug: "about",
    href: "/about",
    menu_type: "page",
    display_order: 2,
    is_active: true,
    show_in_navigation: true,
    children: [],
  },
];

const mockStudents = [
  {
    id: "student-1",
    admission_number: "SVP25001",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@student.example.com",
    status: "active",
    current_section: null,
  },
  {
    id: "student-2",
    admission_number: "SVP25002",
    first_name: "Jane",
    last_name: "Smith",
    email: "jane.smith@student.example.com",
    status: "active",
    current_section: null,
  },
];

export const handlers = [
  // Auth endpoints (note: no /api prefix, directly /auth/...)
  http.post(`${API_URL}/auth/login/`, async ({ request }) => {
    const body = (await request.json()) as { username: string; password: string };
    if (body.username === "admin" && body.password === "admin123") {
      return HttpResponse.json({
        access: "mock-access-token",
        refresh: "mock-refresh-token",
        user: mockAdminUser,
      });
    }
    if (body.username === "testuser" && body.password === "testpass123") {
      return HttpResponse.json({
        access: "mock-access-token",
        refresh: "mock-refresh-token",
        user: mockUser,
      });
    }
    return HttpResponse.json(
      { detail: "Invalid credentials" },
      { status: 401 }
    );
  }),

  http.post(`${API_URL}/auth/logout/`, () => {
    return HttpResponse.json({ detail: "Successfully logged out." });
  }),

  http.post(`${API_URL}/auth/token/refresh/`, () => {
    return HttpResponse.json({
      access: "new-mock-access-token",
    });
  }),

  http.get(`${API_URL}/auth/user/`, () => {
    return HttpResponse.json(mockAdminUser);
  }),

  // Academic endpoints (note: API uses /academics/... not /api/academics/...)
  http.get(`${API_URL}/academics/academic-years/`, () => {
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [mockAcademicYear],
    });
  }),

  http.get(`${API_URL}/academics/academic-years/current/`, () => {
    return HttpResponse.json(mockAcademicYear);
  }),

  http.get(`${API_URL}/academics/students/`, () => {
    return HttpResponse.json({
      count: mockStudents.length,
      next: null,
      previous: null,
      results: mockStudents,
    });
  }),

  http.get(`${API_URL}/academics/students/:id/`, ({ params }) => {
    const student = mockStudents.find((s) => s.id === params.id);
    if (student) {
      return HttpResponse.json(student);
    }
    return HttpResponse.json({ detail: "Not found" }, { status: 404 });
  }),

  http.post(`${API_URL}/academics/students/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "new-student-id",
        ...body,
      },
      { status: 201 }
    );
  }),

  http.put(`${API_URL}/academics/students/:id/`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const student = mockStudents.find((s) => s.id === params.id);
    if (student) {
      return HttpResponse.json({ ...student, ...body });
    }
    return HttpResponse.json({ detail: "Not found" }, { status: 404 });
  }),

  http.delete(`${API_URL}/academics/students/:id/`, ({ params }) => {
    const student = mockStudents.find((s) => s.id === params.id);
    if (student) {
      return new HttpResponse(null, { status: 204 });
    }
    return HttpResponse.json({ detail: "Not found" }, { status: 404 });
  }),

  // CMS endpoints
  http.get(`${API_URL}/cms/navigation-menus/`, () => {
    return HttpResponse.json({
      count: mockNavigationMenus.length,
      next: null,
      previous: null,
      results: mockNavigationMenus,
    });
  }),

  http.get(`${API_URL}/cms/navigation-menus/:id/`, ({ params }) => {
    const menu = mockNavigationMenus.find((m) => m.id === params.id);
    if (menu) {
      return HttpResponse.json(menu);
    }
    return HttpResponse.json({ detail: "Not found" }, { status: 404 });
  }),

  http.post(`${API_URL}/cms/navigation-menus/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "new-menu-id",
        ...body,
        children: [],
      },
      { status: 201 }
    );
  }),

  // Sliders
  http.get(`${API_URL}/cms/sliders/`, () => {
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "slider-1",
          title: "Welcome to Our School",
          subtitle: "Excellence in Education",
          image: "/mock-image.jpg",
          is_active: true,
        },
      ],
    });
  }),

  // Marquees
  http.get(`${API_URL}/cms/marquees/`, () => {
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "marquee-1",
          text: "Admissions open for 2025-26",
          is_active: true,
        },
      ],
    });
  }),

  // ===================
  // ATTENDANCE ENDPOINTS
  // ===================

  http.get(`${API_URL}/attendance/sessions/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "session-1",
          name: "Morning",
          start_time: "08:00:00",
          end_time: "12:00:00",
          is_default: true,
          is_active: true,
        },
        {
          id: "session-2",
          name: "Afternoon",
          start_time: "13:00:00",
          end_time: "17:00:00",
          is_default: false,
          is_active: true,
        },
      ],
    });
  }),

  http.get(`${API_URL}/attendance/records/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "record-1",
          student: "student-1",
          student_name: "John Doe",
          roll_number: "01",
          date: "2025-01-15",
          status: "present",
          session: "session-1",
        },
        {
          id: "record-2",
          student: "student-2",
          student_name: "Jane Smith",
          roll_number: "02",
          date: "2025-01-15",
          status: "present",
          session: "session-1",
        },
      ],
    });
  }),

  http.post(`${API_URL}/attendance/records/bulk_create/`, () => {
    return HttpResponse.json({
      created_count: 2,
      updated_count: 0,
    });
  }),

  http.post(`${API_URL}/attendance/records/mark_all_present/`, () => {
    return HttpResponse.json({
      marked_count: 25,
      message: "All students marked present",
    });
  }),

  http.get(`${API_URL}/attendance/analytics/daily/`, () => {
    return HttpResponse.json({
      date: "2025-01-15",
      total_students: 50,
      present_count: 45,
      absent_count: 3,
      late_count: 2,
      excused_count: 0,
      attendance_percentage: 90.0,
      status_distribution: {
        present: 45,
        absent: 3,
        late: 2,
        excused: 0,
      },
    });
  }),

  http.get(`${API_URL}/attendance/analytics/weekly/`, () => {
    return HttpResponse.json({
      week_start: "2025-01-13",
      week_end: "2025-01-17",
      average_attendance_percentage: 88.5,
      daily_breakdown: [
        { date: "2025-01-13", day: "Monday", present: 45, absent: 5, late: 0, percentage: 90.0 },
        { date: "2025-01-14", day: "Tuesday", present: 43, absent: 7, late: 0, percentage: 86.0 },
        { date: "2025-01-15", day: "Wednesday", present: 47, absent: 2, late: 1, percentage: 94.0 },
      ],
    });
  }),

  http.get(`${API_URL}/attendance/analytics/low-attendance/`, () => {
    return HttpResponse.json({
      threshold: 75,
      count: 2,
      students: [
        {
          student_id: "student-3",
          student_name: "Low Attendance Student",
          roll_number: "03",
          class_name: "Class 5A",
          attendance_percentage: 65.5,
          absent_days: 15,
        },
      ],
    });
  }),

  http.get(`${API_URL}/attendance/settings/`, () => {
    return HttpResponse.json({
      id: "settings-1",
      low_attendance_threshold: 75,
      allow_backdated_entry: true,
      max_backdated_days: 7,
      notify_parents_on_absent: true,
    });
  }),

  http.patch(`${API_URL}/attendance/settings/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: "settings-1",
      low_attendance_threshold: 75,
      allow_backdated_entry: true,
      max_backdated_days: 7,
      notify_parents_on_absent: true,
      ...body,
    });
  }),

  // ===================
  // EXAMS ENDPOINTS
  // ===================

  http.get(`${API_URL}/exams/exam-types/`, () => {
    return HttpResponse.json({
      count: 3,
      next: null,
      previous: null,
      results: [
        {
          id: "type-1",
          name: "Unit Test",
          code: "UT",
          description: "Monthly unit tests",
          default_max_marks: 25,
          weightage: 20,
          display_order: 1,
          is_active: true,
        },
        {
          id: "type-2",
          name: "Half Yearly",
          code: "HY",
          description: "Mid-term examination",
          default_max_marks: 100,
          weightage: 35,
          display_order: 2,
          is_active: true,
        },
        {
          id: "type-3",
          name: "Annual",
          code: "AN",
          description: "Final examination",
          default_max_marks: 100,
          weightage: 45,
          display_order: 3,
          is_active: true,
        },
      ],
    });
  }),

  http.get(`${API_URL}/exams/grading-scales/`, () => {
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "scale-1",
          name: "Standard Grading",
          description: "A-F grading system",
          is_default: true,
          is_active: true,
          ranges: [
            { id: "range-1", grade: "A+", min_percentage: 90, max_percentage: 100, grade_point: 10, description: "Outstanding" },
            { id: "range-2", grade: "A", min_percentage: 80, max_percentage: 89, grade_point: 9, description: "Excellent" },
            { id: "range-3", grade: "B+", min_percentage: 70, max_percentage: 79, grade_point: 8, description: "Very Good" },
            { id: "range-4", grade: "B", min_percentage: 60, max_percentage: 69, grade_point: 7, description: "Good" },
            { id: "range-5", grade: "C", min_percentage: 50, max_percentage: 59, grade_point: 6, description: "Average" },
            { id: "range-6", grade: "D", min_percentage: 35, max_percentage: 49, grade_point: 5, description: "Below Average" },
            { id: "range-7", grade: "F", min_percentage: 0, max_percentage: 34, grade_point: 0, description: "Fail" },
          ],
        },
      ],
    });
  }),

  http.get(`${API_URL}/exams/exams/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "exam-1",
          name: "Unit Test 1 - Mathematics",
          exam_type: "type-1",
          exam_type_name: "Unit Test",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          class_assigned: "section-1",
          class_name: "Class 5A",
          subject: "subject-1",
          subject_name: "Mathematics",
          max_marks: 25,
          passing_marks: 10,
          exam_date: "2025-01-20",
          is_published: false,
          is_locked: false,
          is_active: true,
          marks_entered_count: 10,
          total_students: 30,
        },
        {
          id: "exam-2",
          name: "Unit Test 1 - Science",
          exam_type: "type-1",
          exam_type_name: "Unit Test",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          class_assigned: "section-1",
          class_name: "Class 5A",
          subject: "subject-2",
          subject_name: "Science",
          max_marks: 25,
          passing_marks: 10,
          exam_date: "2025-01-21",
          is_published: true,
          is_locked: true,
          is_active: true,
          marks_entered_count: 30,
          total_students: 30,
        },
      ],
    });
  }),

  http.get(`${API_URL}/exams/exams/:id/`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      name: "Unit Test 1 - Mathematics",
      exam_type: "type-1",
      exam_type_name: "Unit Test",
      academic_year: "ay-2025-26",
      academic_year_name: "2025-26",
      class_assigned: "section-1",
      class_name: "Class 5A",
      subject: "subject-1",
      subject_name: "Mathematics",
      max_marks: 25,
      passing_marks: 10,
      exam_date: "2025-01-20",
      is_published: false,
      is_locked: false,
      is_active: true,
      marks_entered_count: 10,
      total_students: 30,
      marks: [
        { student_id: "student-1", student_name: "John Doe", roll_number: "01", marks_obtained: 22, is_absent: false, percentage: 88, grade: "A", remarks: "" },
        { student_id: "student-2", student_name: "Jane Smith", roll_number: "02", marks_obtained: 20, is_absent: false, percentage: 80, grade: "A", remarks: "" },
      ],
    });
  }),

  http.post(`${API_URL}/exams/exams/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "new-exam-id",
        ...body,
        marks_entered_count: 0,
        total_students: 30,
        is_published: false,
        is_locked: false,
        is_active: true,
      },
      { status: 201 }
    );
  }),

  http.patch(`${API_URL}/exams/exams/:id/`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: params.id,
      ...body,
    });
  }),

  http.delete(`${API_URL}/exams/exams/:id/`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API_URL}/exams/exams/:id/lock/`, ({ params }) => {
    return HttpResponse.json({ id: params.id, is_locked: true });
  }),

  http.post(`${API_URL}/exams/exams/:id/unlock/`, ({ params }) => {
    return HttpResponse.json({ id: params.id, is_locked: false });
  }),

  http.get(`${API_URL}/exams/marks/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        { id: "mark-1", exam: "exam-1", student: "student-1", student_name: "John Doe", roll_number: "01", marks_obtained: 22, is_absent: false, percentage: 88, grade: "A", remarks: "" },
        { id: "mark-2", exam: "exam-1", student: "student-2", student_name: "Jane Smith", roll_number: "02", marks_obtained: 20, is_absent: false, percentage: 80, grade: "A", remarks: "" },
      ],
    });
  }),

  http.post(`${API_URL}/exams/marks/bulk_create/`, () => {
    return HttpResponse.json({
      created_count: 5,
      updated_count: 2,
    });
  }),

  // ===================
  // FEES ENDPOINTS
  // ===================

  // Fee shapes below are the API's (fees/serializers.py); feesApi.ts maps them to the UI types.
  http.get(`${API_URL}/fees/fee-types/`, () => {
    return HttpResponse.json({
      count: 3,
      next: null,
      previous: null,
      results: [
        { id: "cat-1", name: "Tuition Fee", code: "TUI", description: "Monthly tuition fee", is_recurring: true, frequency: "monthly", is_active: true },
        { id: "cat-2", name: "Transport Fee", code: "TRN", description: "School bus transport fee", is_recurring: true, frequency: "monthly", is_active: true },
        { id: "cat-3", name: "Exam Fee", code: "EXM", description: "Examination fee", is_recurring: false, frequency: "yearly", is_active: true },
      ],
    });
  }),

  http.get(`${API_URL}/fees/fee-types/:id/`, ({ params }) => {
    return HttpResponse.json({
      id: params.id, name: "Tuition Fee", code: "TUI", description: "Monthly tuition fee",
      is_recurring: true, frequency: "monthly", is_active: true,
    });
  }),

  http.post(`${API_URL}/fees/fee-types/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: "new-cat-id", is_active: true, ...body }, { status: 201 });
  }),

  http.patch(`${API_URL}/fees/fee-types/:id/`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: params.id, ...body });
  }),

  http.delete(`${API_URL}/fees/fee-types/:id/`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API_URL}/fees/structures/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "struct-1", fee_type: "cat-1", fee_type_name: "Tuition", fee_type_code: "TUI",
          academic_year: "ay-2025-26", academic_year_name: "2025-26",
          grade: "grade-5", grade_name: "Class 5", grade_number: 5,
          amount: "5000.00", due_day: 10, late_fee_per_day: "50.00", max_late_fee: "500.00", is_active: true,
        },
        {
          id: "struct-2", fee_type: "cat-3", fee_type_name: "Exam", fee_type_code: "EXM",
          academic_year: "ay-2025-26", academic_year_name: "2025-26",
          grade: "grade-5", grade_name: "Class 5", grade_number: 5,
          amount: "1000.00", due_day: 1, late_fee_per_day: "0.00", max_late_fee: null, is_active: true,
        },
      ],
    });
  }),

  http.post(`${API_URL}/fees/structures/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: "new-struct-id", ...body }, { status: 201 });
  }),

  http.get(`${API_URL}/fees/discounts/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "disc-1", name: "Sibling Discount", description: "Discount for siblings",
          discount_type: "percentage", discount_type_display: "Percentage", value: "10.00",
          criteria: "sibling", criteria_display: "Sibling Discount",
          applicable_fee_types: [], applicable_fee_type_names: [], is_active: true,
        },
        {
          id: "disc-2", name: "Merit Scholarship", description: "For outstanding academic performance",
          discount_type: "percentage", discount_type_display: "Percentage", value: "25.00",
          criteria: "merit", criteria_display: "Merit Scholarship",
          applicable_fee_types: ["cat-1"], applicable_fee_type_names: ["Tuition Fee"], is_active: true,
        },
      ],
    });
  }),

  http.get(`${API_URL}/fees/student-fees/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "sf-1", student: "student-1", student_name: "John Doe", student_admission_number: "SVP25001",
          fee_structure: "struct-1", fee_type_name: "Tuition", grade_name: "Class 5", academic_year: "ay-2025-26",
          amount: "5000.00", discount: "500.00", final_amount: "4500.00", status: "paid", status_display: "Paid",
          due_date: "2025-01-10", paid_amount: "4500.00", balance: "0.00", payments: [],
        },
        {
          id: "sf-2", student: "student-2", student_name: "Jane Smith", student_admission_number: "SVP25002",
          fee_structure: "struct-1", fee_type_name: "Tuition", grade_name: "Class 5", academic_year: "ay-2025-26",
          amount: "5000.00", discount: "0.00", final_amount: "5000.00", status: "partial", status_display: "Partially Paid",
          due_date: "2025-01-10", paid_amount: "2000.00", balance: "3000.00", payments: [],
        },
      ],
    });
  }),

  http.get(`${API_URL}/fees/payments/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "pay-1", student_fee: "sf-1", student_name: "John Doe", fee_type_name: "Tuition",
          amount: "4500.00", payment_date: "2025-01-08", payment_method: "upi", payment_method_display: "UPI",
          receipt_number: "REC-2025-0001", transaction_id: "TXN123456", remarks: "",
          created_at: "2025-01-08T10:30:00Z", created_by: "prof-1", created_by_name: "Admin User",
        },
        {
          id: "pay-2", student_fee: "sf-2", student_name: "Jane Smith", fee_type_name: "Tuition",
          amount: "2000.00", payment_date: "2025-01-12", payment_method: "cash", payment_method_display: "Cash",
          receipt_number: "REC-2025-0002", transaction_id: "", remarks: "",
          created_at: "2025-01-12T14:15:00Z", created_by: "prof-1", created_by_name: "Admin User",
        },
      ],
    });
  }),

  http.post(`${API_URL}/fees/student-fees/:id/collect_payment/`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        payment: {
          id: "new-pay-id", student_fee: params.id, student_name: "John Doe", fee_type_name: "Tuition",
          payment_date: "2025-01-15", receipt_number: "REC-2025-0003", ...body,
        },
        updated_balance: "0.00",
      },
      { status: 201 }
    );
  }),

  http.post(`${API_URL}/fees/student-fees/generate_fees/`, () => {
    return HttpResponse.json({ created_count: 0, fees: [] }, { status: 201 });
  }),

  http.get(`${API_URL}/fees/reports/fee_summary/`, () => {
    return HttpResponse.json({
      total_fees: "1500000.00", total_collected: "1200000.00", total_pending: "300000.00",
      total_overdue: "50000.00", pending_count: 15, partial_count: 30, paid_count: 100, overdue_count: 5,
      collection_rate: "80.00",
    });
  }),

  // Section seating endpoint
  http.get(`${API_URL}/academics/sections/:id/seating/`, ({ params }) => {
    return HttpResponse.json({
      section: {
        id: params.id,
        name: "A",
        full_name: "Class 5 - A",
        grade: "grade-5",
        grade_name: "Class 5",
        capacity: 8,
        student_count: 3,
        is_active: true,
      },
      room_layout: {
        id: "layout-1",
        name: "Room 101",
        rows: 2,
        columns: 2,
        total_seats: 8,
        desk_count: 4,
        description: "Standard layout",
        is_active: true,
        desks: [
          { id: "desk-1", row: 0, column: 0, capacity: 2, is_active: true, label: "R1-C1" },
          { id: "desk-2", row: 0, column: 1, capacity: 2, is_active: true, label: "R1-C2" },
          { id: "desk-3", row: 1, column: 0, capacity: 2, is_active: true, label: "R2-C1" },
          { id: "desk-4", row: 1, column: 1, capacity: 2, is_active: true, label: "R2-C2" },
        ],
      },
      seating_assignments: [
        {
          id: "assignment-1",
          section: params.id,
          desk: "desk-1",
          student: "student-1",
          position: 1,
          student_info: {
            id: "student-1",
            first_name: "John",
            last_name: "Doe",
            roll_number: "01",
            admission_number: "SVP25001",
            photo_url: "http://localhost:8000/media/students/photos/john.jpg",
          },
          desk_info: { id: "desk-1", row: 0, column: 0, capacity: 2, label: "R1-C1" },
        },
        {
          id: "assignment-2",
          section: params.id,
          desk: "desk-1",
          student: "student-2",
          position: 2,
          student_info: {
            id: "student-2",
            first_name: "Jane",
            last_name: "Smith",
            roll_number: "02",
            admission_number: "SVP25002",
            photo_url: null,
          },
          desk_info: { id: "desk-1", row: 0, column: 0, capacity: 2, label: "R1-C1" },
        },
      ],
      unassigned_students: [
        {
          id: "student-3",
          first_name: "Alex",
          last_name: "Johnson",
          roll_number: "03",
          admission_number: "SVP25003",
          photo_url: "http://localhost:8000/media/students/photos/alex.jpg",
        },
      ],
    });
  }),

  // Auto-assign seating
  http.post(`${API_URL}/academics/seating-assignments/auto-assign/`, () => {
    return HttpResponse.json({
      message: "Auto-assigned 3 students to desks",
      assigned_count: 3,
      unassigned_count: 0,
      assignments: [],
      unassigned_students: [],
    });
  }),

  // Swap seats
  http.post(`${API_URL}/academics/seating-assignments/swap/`, () => {
    return HttpResponse.json({
      message: "Seats swapped successfully",
      assignment_1: {},
      assignment_2: {},
    });
  }),

  // Clear seating
  http.post(`${API_URL}/academics/seating-assignments/clear/`, () => {
    return HttpResponse.json({
      message: "Cleared all seating assignments",
      cleared_count: 3,
    });
  }),

  // Sections endpoint (for academics)
  http.get(`${API_URL}/academics/sections/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        { id: "section-1", name: "A", full_name: "Class 5 - A", grade: "grade-5", grade_name: "Class 5", capacity: 35, student_count: 30, is_active: true },
        { id: "section-2", name: "B", full_name: "Class 5 - B", grade: "grade-5", grade_name: "Class 5", capacity: 35, student_count: 28, is_active: true },
      ],
    });
  }),

  // Subjects endpoint
  http.get(`${API_URL}/academics/subjects/`, () => {
    return HttpResponse.json({
      count: 3,
      next: null,
      previous: null,
      results: [
        { id: "subject-1", name: "Mathematics", code: "MATH", description: "Mathematics", is_active: true },
        { id: "subject-2", name: "Science", code: "SCI", description: "Science", is_active: true },
        { id: "subject-3", name: "English", code: "ENG", description: "English Language", is_active: true },
      ],
    });
  }),

  // Section detail endpoint
  http.get(`${API_URL}/academics/sections/:id/`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      grade: "grade-5",
      grade_name: "Class 5",
      grade_number: 5,
      name: "A",
      full_name: "Class 5 - A",
      capacity: 35,
      room_layout: "layout-1",
      room_layout_info: { id: "layout-1", name: "Room 101", rows: 5, columns: 7, total_seats: 35 },
      academic_year: "ay-2025-26",
      academic_year_name: "2025-26",
      student_count: 30,
      capacity_utilization: 85.7,
      capacity_status: "available",
      is_active: true,
    });
  }),

  // Section students endpoint
  http.get(`${API_URL}/academics/sections/:id/students/`, () => {
    return HttpResponse.json([
      { id: "student-1", first_name: "John", last_name: "Doe", roll_number: "01", admission_number: "SVP25001" },
      { id: "student-2", first_name: "Jane", last_name: "Smith", roll_number: "02", admission_number: "SVP25002" },
    ]);
  }),

  // Grade detail endpoint (for grade subjects)
  http.get(`${API_URL}/academics/grades/:id/`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      number: 5,
      name: "Class 5",
      academic_year: "ay-2025-26",
      is_active: true,
      subjects: [
        { id: "subject-1", name: "Mathematics", code: "MATH", description: "", is_active: true },
        { id: "subject-2", name: "Science", code: "SCI", description: "", is_active: true },
        { id: "subject-3", name: "English", code: "ENG", description: "", is_active: true },
      ],
    });
  }),

  // ===================
  // SUBJECT-TEACHER ENDPOINTS
  // ===================

  http.get(`${API_URL}/academics/subject-teachers/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "st-1",
          section: "section-1",
          subject: "subject-1",
          teacher: "teacher-1",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          periods_per_week: 6,
          is_active: true,
          section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
          subject_info: { id: "subject-1", name: "Mathematics", code: "MATH" },
          teacher_info: { id: "teacher-1", full_name: "Mrs. Sharma", email: "sharma@school.com" },
        },
        {
          id: "st-2",
          section: "section-1",
          subject: "subject-2",
          teacher: "teacher-2",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          periods_per_week: 5,
          is_active: true,
          section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
          subject_info: { id: "subject-2", name: "Science", code: "SCI" },
          teacher_info: { id: "teacher-2", full_name: "Mr. Patel", email: "patel@school.com" },
        },
      ],
    });
  }),

  http.get(`${API_URL}/academics/subject-teachers/:id/`, ({ params }) => {
    return HttpResponse.json({
      id: params.id,
      section: "section-1",
      subject: "subject-1",
      teacher: "teacher-1",
      academic_year: "ay-2025-26",
      academic_year_name: "2025-26",
      periods_per_week: 6,
      is_active: true,
      section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
      subject_info: { id: "subject-1", name: "Mathematics", code: "MATH" },
      teacher_info: { id: "teacher-1", full_name: "Mrs. Sharma", email: "sharma@school.com" },
    });
  }),

  http.post(`${API_URL}/academics/subject-teachers/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "new-st-id",
        ...body,
        academic_year_name: "2025-26",
        is_active: true,
        section_info: { id: body.section, name: "A", full_name: "Class 5 - A", grade_number: 5 },
        subject_info: { id: body.subject, name: "Mathematics", code: "MATH" },
        teacher_info: { id: body.teacher, full_name: "New Teacher", email: "new@school.com" },
      },
      { status: 201 }
    );
  }),

  http.patch(`${API_URL}/academics/subject-teachers/:id/`, async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({
      id: params.id,
      section: "section-1",
      subject: "subject-1",
      ...body,
      academic_year_name: "2025-26",
      is_active: true,
      section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
      subject_info: { id: "subject-1", name: "Mathematics", code: "MATH" },
      teacher_info: { id: "teacher-1", full_name: "Mrs. Sharma", email: "sharma@school.com" },
    });
  }),

  http.delete(`${API_URL}/academics/subject-teachers/:id/`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // ===================
  // HR ENDPOINTS
  // ===================

  http.get(`${API_URL}/hr/employees/`, () => {
    return HttpResponse.json([
      {
        id: "teacher-1",
        employee_code: "EMP001",
        name: "Mrs. Sharma",
        email: "sharma@school.com",
        department: "dept-1",
        department_name: "Teaching Staff",
        designation: "desig-1",
        designation_name: "Teacher",
        is_department_head: false,
        reports_to: null,
        reports_to_name: null,
        joining_date: "2020-06-01",
        confirmation_date: "2020-12-01",
        employment_status: "active",
        employment_type: "permanent",
      },
      {
        id: "teacher-2",
        employee_code: "EMP002",
        name: "Mr. Patel",
        email: "patel@school.com",
        department: "dept-1",
        department_name: "Teaching Staff",
        designation: "desig-1",
        designation_name: "Teacher",
        is_department_head: false,
        reports_to: null,
        reports_to_name: null,
        joining_date: "2019-04-01",
        confirmation_date: "2019-10-01",
        employment_status: "active",
        employment_type: "permanent",
      },
      {
        id: "teacher-3",
        employee_code: "EMP003",
        name: "Ms. Verma",
        email: "verma@school.com",
        department: "dept-1",
        department_name: "Teaching Staff",
        designation: "desig-1",
        designation_name: "Teacher",
        is_department_head: false,
        reports_to: null,
        reports_to_name: null,
        joining_date: "2021-07-01",
        confirmation_date: "2022-01-01",
        employment_status: "active",
        employment_type: "permanent",
      },
    ]);
  }),

  // ===================
  // EXAMS ENDPOINTS (academics prefix - actual API paths)
  // ===================

  http.get(`${API_URL}/academics/exam-types/`, () => {
    return HttpResponse.json({
      count: 3,
      next: null,
      previous: null,
      results: [
        {
          id: "type-1",
          name: "Unit Test",
          code: "UT",
          description: "Monthly unit tests",
          default_max_marks: 25,
          weightage: 20,
          display_order: 1,
          is_active: true,
        },
        {
          id: "type-2",
          name: "Half Yearly",
          code: "HY",
          description: "Mid-term examination",
          default_max_marks: 100,
          weightage: 35,
          display_order: 2,
          is_active: true,
        },
        {
          id: "type-3",
          name: "Annual",
          code: "AN",
          description: "Final examination",
          default_max_marks: 100,
          weightage: 45,
          display_order: 3,
          is_active: true,
        },
      ],
    });
  }),

  http.get(`${API_URL}/academics/exams/`, () => {
    return HttpResponse.json({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: "exam-1",
          name: "Unit Test 1 - Mathematics",
          exam_type: "type-1",
          exam_type_name: "Unit Test",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          class_assigned: "section-1",
          class_name: "Class 5A",
          subject: "subject-1",
          subject_name: "Mathematics",
          max_marks: 25,
          passing_marks: 10,
          exam_date: "2025-01-20",
          is_published: false,
          is_locked: false,
          is_active: true,
          marks_entered_count: 10,
          total_students: 30,
        },
        {
          id: "exam-2",
          name: "Unit Test 1 - Science",
          exam_type: "type-1",
          exam_type_name: "Unit Test",
          academic_year: "ay-2025-26",
          academic_year_name: "2025-26",
          class_assigned: "section-1",
          class_name: "Class 5A",
          subject: "subject-2",
          subject_name: "Science",
          max_marks: 25,
          passing_marks: 10,
          exam_date: "2025-01-21",
          is_published: true,
          is_locked: true,
          is_active: true,
          marks_entered_count: 30,
          total_students: 30,
        },
      ],
    });
  }),

  http.post(`${API_URL}/academics/exams/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      { id: "new-exam-id", ...body, marks_entered_count: 0, total_students: 30 },
      { status: 201 }
    );
  }),

  // ===================
  // BULK ASSIGN FEES ENDPOINT
  // ===================

  http.post(`${API_URL}/fees/student-fees/bulk-assign/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const studentIds = (body.student_ids as string[]) || [];
    return HttpResponse.json({
      created_count: studentIds.length,
      skipped_count: 0,
      errors: [],
    });
  }),
];
