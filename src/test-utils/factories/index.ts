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
  unassigned_students: Array<{
    id: string;
    first_name: string;
    last_name: string;
    roll_number: string;
    admission_number: string;
    photo_url: string | null;
  }>;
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
