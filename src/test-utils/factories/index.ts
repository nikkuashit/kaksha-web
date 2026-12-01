/**
 * Test data factories for frontend tests.
 * These generate mock data for testing components.
 */

// Counter for generating unique IDs
let idCounter = 0;
const generateId = (): string => `test-id-${++idCounter}`;

// Reset counter between test runs
export const resetFactoryCounters = (): void => {
  idCounter = 0;
};

// User factories
export interface MockUser {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_superuser: boolean;
}

export const createMockUser = (overrides: Partial<MockUser> = {}): MockUser => ({
  id: generateId(),
  username: `user${idCounter}`,
  email: `user${idCounter}@example.com`,
  first_name: "Test",
  last_name: "User",
  is_staff: false,
  is_superuser: false,
  ...overrides,
});

export const createMockAdminUser = (overrides: Partial<MockUser> = {}): MockUser =>
  createMockUser({
    username: "admin",
    email: "admin@example.com",
    first_name: "Admin",
    last_name: "User",
    is_staff: true,
    is_superuser: true,
    ...overrides,
  });

// Student factories
export interface MockStudent {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  gender: "male" | "female" | "other";
  status: "active" | "inactive" | "graduated" | "transferred";
  current_section: string | null;
  academic_year: string | null;
  phone: string;
  address_line1: string;
  city: string;
  state: string;
  postal_code: string;
}

export const createMockStudent = (overrides: Partial<MockStudent> = {}): MockStudent => {
  const id = generateId();
  return {
    id,
    admission_number: `SVP25${String(idCounter).padStart(3, "0")}`,
    first_name: "Student",
    last_name: `Test${idCounter}`,
    email: `student${idCounter}@student.example.com`,
    date_of_birth: "2010-05-15",
    gender: "male",
    status: "active",
    current_section: null,
    academic_year: null,
    phone: "+91-9876543210",
    address_line1: "123 Test Street",
    city: "Korba",
    state: "Chhattisgarh",
    postal_code: "495677",
    ...overrides,
  };
};

// Navigation Menu factories
export interface MockNavigationMenu {
  id: string;
  title: string;
  slug: string;
  href: string;
  menu_type: "page" | "section" | "dropdown" | "external";
  display_order: number;
  is_active: boolean;
  show_in_navigation: boolean;
  show_in_footer: boolean;
  children: MockNavigationMenu[];
}

export const createMockNavigationMenu = (
  overrides: Partial<MockNavigationMenu> = {}
): MockNavigationMenu => {
  const id = generateId();
  return {
    id,
    title: `Menu ${idCounter}`,
    slug: `menu-${idCounter}`,
    href: `/menu-${idCounter}`,
    menu_type: "page",
    display_order: idCounter,
    is_active: true,
    show_in_navigation: true,
    show_in_footer: false,
    children: [],
    ...overrides,
  };
};

// Academic Year factories
export interface MockAcademicYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: "planning" | "active" | "completed";
  is_current: boolean;
  is_active: boolean;
}

export const createMockAcademicYear = (
  overrides: Partial<MockAcademicYear> = {}
): MockAcademicYear => ({
  id: generateId(),
  name: "2025-26",
  start_date: "2025-04-01",
  end_date: "2026-03-31",
  status: "active",
  is_current: true,
  is_active: true,
  ...overrides,
});

// Grade factories
export interface MockGrade {
  id: string;
  number: number;
  name: string;
  academic_year: string;
  is_active: boolean;
}

export const createMockGrade = (overrides: Partial<MockGrade> = {}): MockGrade => ({
  id: generateId(),
  number: 5,
  name: "Class 5",
  academic_year: "ay-2025-26",
  is_active: true,
  ...overrides,
});

// Section factories
export interface MockSection {
  id: string;
  name: string;
  grade: string;
  academic_year: string;
  capacity: number;
  is_active: boolean;
}

export const createMockSection = (overrides: Partial<MockSection> = {}): MockSection => ({
  id: generateId(),
  name: "A",
  grade: "grade-5",
  academic_year: "ay-2025-26",
  capacity: 65,
  is_active: true,
  ...overrides,
});

// Desk factories
export interface MockDesk {
  id: string;
  row: number;
  column: number;
  capacity: number;
  is_active: boolean;
  label: string;
}

export const createMockDesk = (overrides: Partial<MockDesk> = {}): MockDesk => ({
  id: generateId(),
  row: 0,
  column: 0,
  capacity: 2,
  is_active: true,
  label: `R1-C1`,
  ...overrides,
});

// Room Layout factories
export interface MockRoomLayout {
  id: string;
  name: string;
  rows: number;
  columns: number;
  total_seats: number;
  desk_count: number;
  description: string;
  desks: MockDesk[];
  is_active: boolean;
}

export const createMockRoomLayout = (
  overrides: Partial<MockRoomLayout> = {}
): MockRoomLayout => ({
  id: generateId(),
  name: "Room 101 Layout",
  rows: 2,
  columns: 2,
  total_seats: 8,
  desk_count: 4,
  description: "Standard classroom layout",
  desks: [],
  is_active: true,
  ...overrides,
});

// Seating Assignment factories
export interface MockSeatingAssignment {
  id: string;
  section: string;
  desk: string;
  student: string;
  position: number;
  student_info: {
    id: string;
    first_name: string;
    last_name: string;
    roll_number: string;
    admission_number: string;
    photo_url: string | null;
  };
  desk_info: {
    id: string;
    row: number;
    column: number;
    capacity: number;
    label: string;
  };
}

export const createMockSeatingAssignment = (
  overrides: Partial<MockSeatingAssignment> = {}
): MockSeatingAssignment => {
  const id = generateId();
  const deskId = `desk-${idCounter}`;
  const studentId = `student-${idCounter}`;
  return {
    id,
    section: "section-1",
    desk: deskId,
    student: studentId,
    position: 1,
    student_info: {
      id: studentId,
      first_name: "Student",
      last_name: `Test${idCounter}`,
      roll_number: String(idCounter).padStart(2, "0"),
      admission_number: `SVP25${String(idCounter).padStart(3, "0")}`,
      photo_url: null,
    },
    desk_info: {
      id: deskId,
      row: 0,
      column: 0,
      capacity: 2,
      label: "R1-C1",
    },
    ...overrides,
  };
};

// Section Seating Response factory
export interface MockSectionSeatingResponse {
  section: MockSection;
  room_layout: MockRoomLayout | null;
  seating_assignments: MockSeatingAssignment[];
  unassigned_students: {
    id: string;
    first_name: string;
    last_name: string;
    roll_number: string;
    admission_number: string;
    photo_url: string | null;
  }[];
}

export const createMockSectionSeatingResponse = (
  overrides: Partial<MockSectionSeatingResponse> = {}
): MockSectionSeatingResponse => ({
  section: createMockSection(),
  room_layout: createMockRoomLayout(),
  seating_assignments: [],
  unassigned_students: [],
  ...overrides,
});

// Full Section factory (matches Section interface from academicsApi)
export interface MockFullSection {
  id: string;
  grade: string;
  grade_name: string;
  grade_number: number;
  name: string;
  full_name: string;
  capacity: number | null;
  room_number?: string;
  room_layout?: string;
  room_layout_info?: {
    id: string;
    name: string;
    rows: number;
    columns: number;
    total_seats: number;
  };
  class_teacher?: string;
  class_teacher_info?: {
    id: string;
    full_name: string;
    email?: string;
    phone?: string;
  };
  class_teacher_name?: string;
  academic_year: string;
  academic_year_name: string;
  student_count: number;
  capacity_utilization: number;
  capacity_status: "available" | "full" | "over_capacity" | "unknown";
  is_active: boolean;
}

export const createMockFullSection = (
  overrides: Partial<MockFullSection> = {}
): MockFullSection => ({
  id: generateId(),
  grade: "grade-5",
  grade_name: "Class 5",
  grade_number: 5,
  name: "A",
  full_name: "Class 5 - A",
  capacity: 35,
  room_layout: "layout-1",
  room_layout_info: {
    id: "layout-1",
    name: "Room 101",
    rows: 5,
    columns: 7,
    total_seats: 35,
  },
  academic_year: "ay-2025-26",
  academic_year_name: "2025-26",
  student_count: 30,
  capacity_utilization: 85.7,
  capacity_status: "available",
  is_active: true,
  ...overrides,
});

// Subject factory
export interface MockSubject {
  id: string;
  name: string;
  code: string;
  description?: string;
  is_active: boolean;
}

export const createMockSubject = (
  overrides: Partial<MockSubject> = {}
): MockSubject => ({
  id: generateId(),
  name: `Subject ${idCounter}`,
  code: `SUB${idCounter}`,
  description: "",
  is_active: true,
  ...overrides,
});

// SubjectTeacher factory
export interface MockSubjectTeacher {
  id: string;
  section: string;
  subject: string;
  teacher: string;
  academic_year: string;
  academic_year_name: string;
  periods_per_week: number | null;
  is_active: boolean;
  section_info: { id: string; name: string; full_name: string; grade_number: number };
  subject_info: { id: string; name: string; code: string };
  teacher_info: { id: string; full_name: string; email: string | null };
}

export const createMockSubjectTeacher = (
  overrides: Partial<MockSubjectTeacher> = {}
): MockSubjectTeacher => {
  const id = generateId();
  return {
    id,
    section: "section-1",
    subject: `subject-${idCounter}`,
    teacher: `teacher-${idCounter}`,
    academic_year: "ay-2025-26",
    academic_year_name: "2025-26",
    periods_per_week: 5,
    is_active: true,
    section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
    subject_info: { id: `subject-${idCounter}`, name: `Subject ${idCounter}`, code: `SUB${idCounter}` },
    teacher_info: { id: `teacher-${idCounter}`, full_name: `Teacher ${idCounter}`, email: `teacher${idCounter}@school.com` },
    ...overrides,
  };
};

// Employee factory (matches EmployeeProfile)
export interface MockEmployee {
  id: string;
  employee_code: string;
  name: string;
  email: string;
  department: string;
  department_name: string;
  designation: string;
  designation_name: string;
  is_department_head: boolean;
  reports_to: string | null;
  reports_to_name: string | null;
  joining_date: string;
  confirmation_date: string | null;
  employment_status: string;
  employment_type: string;
}

export const createMockEmployee = (
  overrides: Partial<MockEmployee> = {}
): MockEmployee => ({
  id: generateId(),
  employee_code: `EMP${String(idCounter).padStart(3, "0")}`,
  name: `Teacher ${idCounter}`,
  email: `teacher${idCounter}@school.com`,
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
  ...overrides,
});

// ExamListItem factory
export interface MockExamListItem {
  id: string;
  name: string;
  exam_type: string;
  exam_type_name: string;
  academic_year: string;
  academic_year_name: string;
  class_assigned: string;
  class_name: string;
  subject: string;
  subject_name: string;
  max_marks: number;
  passing_marks: number;
  exam_date: string;
  is_published: boolean;
  is_locked: boolean;
  is_active: boolean;
  marks_entered_count: number;
  total_students: number;
  created_at: string;
  updated_at: string;
}

export const createMockExamListItem = (
  overrides: Partial<MockExamListItem> = {}
): MockExamListItem => ({
  id: generateId(),
  name: `Exam ${idCounter}`,
  exam_type: "type-1",
  exam_type_name: "Unit Test",
  academic_year: "ay-2025-26",
  academic_year_name: "2025-26",
  class_assigned: "section-1",
  class_name: "Class 5A",
  subject: "subject-1",
  subject_name: "Mathematics",
  max_marks: 100,
  passing_marks: 33,
  exam_date: "2025-03-15",
  is_published: false,
  is_locked: false,
  is_active: true,
  marks_entered_count: 0,
  total_students: 30,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

// FeeStructureListItem factory
export interface MockFeeStructureListItem {
  id: string;
  name: string;
  academic_year: string;
  academic_year_name: string;
  grade: string | null;
  grade_name: string;
  grade_number: number | null;
  category: string;
  category_name: string;
  category_code: string;
  amount: number;
  frequency: string;
  frequency_display: string;
  due_day_of_month: number;
  late_fee_type: string;
  late_fee_type_display: string;
  late_fee_value: number;
  grace_period_days: number;
  max_late_fee: number | null;
  is_refundable: boolean;
  is_active: boolean;
  student_count: number;
}

export const createMockFeeStructure = (
  overrides: Partial<MockFeeStructureListItem> = {}
): MockFeeStructureListItem => ({
  id: generateId(),
  name: `Fee Structure ${idCounter}`,
  academic_year: "ay-2025-26",
  academic_year_name: "2025-26",
  grade: "grade-5",
  grade_name: "Class 5",
  grade_number: 5,
  category: "cat-1",
  category_name: "Tuition Fee",
  category_code: "TUI",
  amount: 5000,
  frequency: "monthly",
  frequency_display: "Monthly",
  due_day_of_month: 10,
  late_fee_type: "percentage_per_month",
  late_fee_type_display: "Percentage Per Month",
  late_fee_value: 5,
  grace_period_days: 7,
  max_late_fee: null,
  is_refundable: false,
  is_active: true,
  student_count: 25,
  ...overrides,
});

// StudentFeeListItem factory
export interface MockStudentFeeListItem {
  id: string;
  student: string;
  student_name: string;
  student_admission_number: string;
  student_grade: number | null;
  student_section: string | null;
  fee_structure: string;
  fee_name: string;
  category_name: string;
  period_start: string;
  period_end: string;
  due_date: string;
  base_amount: number;
  discount_amount: number;
  late_fee_amount: number;
  final_amount: number;
  paid_amount: number;
  balance_due: number;
  status: string;
  status_display: string;
  is_overdue: boolean;
  days_overdue: number;
}

export const createMockStudentFee = (
  overrides: Partial<MockStudentFeeListItem> = {}
): MockStudentFeeListItem => ({
  id: generateId(),
  student: `student-${idCounter}`,
  student_name: `Student ${idCounter}`,
  student_admission_number: `SVP25${String(idCounter).padStart(3, "0")}`,
  student_grade: 5,
  student_section: "A",
  fee_structure: "struct-1",
  fee_name: "Tuition Fee",
  category_name: "Tuition Fee",
  period_start: "2025-01-01",
  period_end: "2025-01-31",
  due_date: "2025-01-10",
  base_amount: 5000,
  discount_amount: 0,
  late_fee_amount: 0,
  final_amount: 5000,
  paid_amount: 0,
  balance_due: 5000,
  status: "pending",
  status_display: "Pending",
  is_overdue: false,
  days_overdue: 0,
  ...overrides,
});

// ExamType factory
export interface MockExamType {
  id: string;
  name: string;
  code: string;
  description: string;
  default_max_marks: number;
  weightage: number;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const createMockExamType = (
  overrides: Partial<MockExamType> = {}
): MockExamType => ({
  id: generateId(),
  name: `Exam Type ${idCounter}`,
  code: `ET${idCounter}`,
  description: "",
  default_max_marks: 100,
  weightage: 25,
  display_order: idCounter,
  is_active: true,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

// Paginated response factory
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const createPaginatedResponse = <T>(
  results: T[],
  overrides: Partial<Omit<PaginatedResponse<T>, "results">> = {}
): PaginatedResponse<T> => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  ...overrides,
});
