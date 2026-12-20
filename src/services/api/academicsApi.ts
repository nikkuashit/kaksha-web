import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

// Helper to get auth headers
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Types
export interface AcademicYear {
  id: string  // UUID
  name: string
  start_date: string
  end_date: string
  is_current: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StudentCredentials {
  username: string
  password: string
}

export interface StudentPhoto {
  id: string
  image_url: string
  uploaded_at: string
  academic_year?: string
  width?: number
  height?: number
  status: 'pending' | 'approved' | 'rejected' | 'expired'
  is_current: boolean
}

export interface Student {
  id: string  // UUID
  first_name: string
  last_name: string
  email?: string
  admission_number: string
  roll_number?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  current_section?: string  // UUID
  section_name?: string
  academic_year?: string  // UUID
  academic_year_name?: string
  status: 'active' | 'inactive' | 'graduated' | 'transferred'
  phone?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
  user_profile?: number
  user_credentials?: StudentCredentials
  photo?: string
  current_photo?: {
    id: string
    image_url: string
    uploaded_at: string
    academic_year?: string
    width?: number
    height?: number
  }
  has_current_photo?: boolean
  photo_pending_approval?: boolean
  created_at: string
  updated_at: string
}

export interface StudentCreatePayload {
  first_name: string
  last_name: string
  email?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  current_section?: string  // UUID
  academic_year?: string  // UUID
  phone?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
}

export interface StudentUpdatePayload extends Partial<StudentCreatePayload> {
  status?: 'active' | 'inactive' | 'graduated' | 'transferred'
  roll_number?: string
}

export interface StudentCreateResponse extends Student {
  user_credentials: StudentCredentials
}

// Admission Types
export interface ParentInfo {
  first_name: string
  last_name: string
  email?: string
  phone: string
  relation: 'father' | 'mother' | 'guardian'
  occupation?: string
  address?: string
}

export interface AdmissionPayload {
  // Student info
  first_name: string
  last_name: string
  email?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  blood_group?: string
  current_section: string  // UUID
  academic_year?: string  // UUID
  phone?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  // Parent info
  create_parent_account?: boolean
  parent_info?: ParentInfo
  link_existing_parent?: string
  /** Set after the API answered 409 possible_duplicate and the user confirmed. */
  confirm_not_duplicate?: boolean
}

export interface ParentCredentials {
  username: string
  password: string
  name: string
  phone: string
}

export interface AdmissionResponse {
  id: string
  admission_number: string
  roll_number: string
  first_name: string
  last_name: string
  full_name: string
  email: string
  current_section: string
  section_name: string
  academic_year: string
  academic_year_name: string
  gender: string
  status: string
  student_credentials: {
    username: string
    password: string
    must_change_password: boolean
  }
  parent_credentials: {
    parent_id: string
    name: string
    relation: string
    phone: string
    existing_account: boolean
    username?: string
    password?: string
  }[]
  created_at: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

// GradeType (admin-configurable grade definitions)
export type GradeCategory = 'pre_primary' | 'primary' | 'middle' | 'secondary' | 'senior_secondary'

export interface GradeType {
  id: string
  number: number
  name: string
  short_name: string
  category: GradeCategory
  display_order: number
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface GradeTypeCreatePayload {
  number: number
  name: string
  short_name?: string
  category?: GradeCategory
  display_order?: number
  description?: string
  is_active?: boolean
}

export interface GradeTypeUpdatePayload extends Partial<GradeTypeCreatePayload> {}

export interface GradeTypeCategories {
  categories: Array<{ value: GradeCategory; label: string }>
}

// Subject Types
export interface Subject {
  id: string
  name: string
  code: string
  description?: string
  is_active: boolean
}

export interface SectionInfo {
  id: string
  name: string
  full_name: string
  capacity: number | null  // Derived from room layout; null if no layout assigned
  student_count: number
  class_teacher_name?: string
}

export interface Grade {
  id: string
  number: number
  name: string
  description?: string
  academic_year: string
  academic_year_name: string
  subjects: Subject[]
  sections: SectionInfo[]
  section_count: number
  student_count: number
  subject_count: number
  total_capacity: number  // Sum of capacities from sections with room layouts
  capacity_utilization: number
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface GradeCreatePayload {
  number: number
  name: string
  description?: string
  academic_year: string
  subject_ids?: string[]
  display_order?: number
  is_active?: boolean
}

export interface GradeUpdatePayload extends Partial<GradeCreatePayload> {}

// Section Types
export interface Section {
  id: string
  grade: string
  grade_info?: {
    id: string
    number: number
    name: string
  }
  grade_name: string
  grade_number: number
  name: string
  full_name: string
  capacity: number | null  // Derived from room layout; null if no layout assigned
  room_number?: string
  room_layout?: string
  room_layout_info?: {
    id: string
    name: string
    rows: number
    columns: number
    total_seats: number
  }
  class_teacher?: string
  class_teacher_info?: {
    id: string
    full_name: string
    email?: string
    phone?: string
  }
  class_teacher_name?: string
  academic_year: string
  academic_year_name: string
  student_count: number
  capacity_utilization: number
  capacity_status: 'available' | 'full' | 'over_capacity' | 'unknown'
  is_active: boolean
  created_at: string
  updated_at: string
}

// Subject Teacher Assignment Types
export interface SubjectTeacherInfo {
  section_info: {
    id: string
    name: string
    full_name: string
    grade_number: number
  }
  subject_info: {
    id: string
    name: string
    code: string
  }
  teacher_info: {
    id: string
    full_name: string
    email: string | null
  }
}

export interface SubjectTeacher extends SubjectTeacherInfo {
  id: string
  section: string
  subject: string
  teacher: string
  academic_year: string
  academic_year_name: string
  periods_per_week: number | null
  is_active: boolean
}

export interface SubjectTeacherCreate {
  section: string
  subject: string
  teacher: string
  academic_year: string
  periods_per_week?: number
}

export interface SubjectTeacherFilters {
  section?: string
  grade?: string
  subject?: string
  teacher?: string
  academic_year?: string
  is_active?: string
  search?: string
}

export interface SectionCreatePayload {
  grade: string
  name: string
  room_number?: string
  room_layout?: string | null
  class_teacher?: string
  academic_year?: string
  is_active?: boolean
}

export interface SectionUpdatePayload extends Partial<SectionCreatePayload> {}

// Room Layout & Seating Types
export interface Desk {
  id: string
  room_layout: string
  row: number
  column: number
  capacity: number
  is_active: boolean
  label: string
}

export interface RoomLayout {
  id: string
  name: string
  rows: number
  columns: number
  total_seats: number
  desk_count: number
  sections_count: number
  description: string
  desks?: Desk[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface RoomLayoutCreatePayload {
  name: string
  rows: number
  columns: number
  description?: string
  desks_data?: { row: number; column: number; capacity: number; is_active: boolean; label?: string }[]
}

export interface RoomLayoutUpdatePayload extends Partial<RoomLayoutCreatePayload> {}

export interface SeatingAssignment {
  id: string
  section: string
  desk: string
  student: string
  position: number
  student_info: {
    id: string
    first_name: string
    last_name: string
    roll_number: string
    admission_number: string
    gender: string
    photo_url: string | null
  }
  desk_info: {
    id: string
    row: number
    column: number
    capacity: number
    label: string
  }
  created_at: string
  updated_at: string
}

export interface SectionSeatingResponse {
  section: Section
  room_layout: RoomLayout & { desks: Desk[] } | null
  seating_assignments: SeatingAssignment[]
  unassigned_students: {
    id: string
    first_name: string
    last_name: string
    roll_number: string
    admission_number: string
    gender: string
    photo_url: string | null
  }[]
}

export type GenderMode = 'none' | 'same_gender_desk' | 'gender_columns' | 'alternating_rows'
export type GenderPriority = 'female_first' | 'male_first'
export type SortBy = 'roll_number' | 'alphabetical' | 'random'

export interface AutoAssignConstraints {
  gender_mode?: GenderMode
  gender_priority?: GenderPriority
  sort_by?: SortBy
}

export interface AutoAssignResponse {
  message: string
  assigned_count: number
  unassigned_count: number
  assignments: SeatingAssignment[]
  unassigned_students: {
    id: string
    first_name: string
    last_name: string
    roll_number: string
    gender: string
    photo_url: string | null
  }[]
  constraints_applied?: Record<string, string>
  warnings?: string[]
}

// ─── Allocation Types ───────────────────────────────────────────────

export interface PoolStudent {
  id: string
  enrollment_id: string
  first_name: string
  last_name: string
  gender: 'male' | 'female' | 'other'
  roll_number: string
}

export interface PoolStudentsResponse {
  count: number
  students: PoolStudent[]
}

export interface AllocationConstraints {
  gender_mode?: 'none' | 'balanced'
  sort_by?: 'roll_number' | 'alphabetical' | 'random'
}

export interface AllocationAssignment {
  enrollment_id: string
  student_id: string
  section_id: string
  section_name: string
}

export interface AllocationUnassigned {
  student_id: string
  student_name: string
  reason: string
}

export interface AllocationSectionStat {
  section_id: string
  section_name: string
  current_strength: number
  new_assignments: number
  total_after: number
  capacity: number
  fill_pct: number
  male: number
  female: number
  other: number
}

export interface AllocationPreviewResponse {
  assignments: AllocationAssignment[]
  unassigned: AllocationUnassigned[]
  statistics: {
    sections: AllocationSectionStat[]
    total_assigned: number
    total_unassigned: number
  }
  warnings: string[]
  constraints_applied: Record<string, string>
}

export interface AllocationCommitPayload {
  assignments: { enrollment_id: string; section_id: string }[]
}

export interface AllocationCommitResponse {
  updated: number
  errors: string[]
}

// ─── Exam Bulk Create Types ─────────────────────────────────────────

export interface ExamBulkCreatePayload {
  exam_type_id: string
  default_max_marks?: number
  exams?: { subject_id: string; exam_date?: string; max_marks?: number }[]
}

export interface ExamBulkCreateResponse {
  created: number
  skipped: number
  exams: {
    id: string
    subject: string
    exam_date: string | null
    max_marks: number
    name: string
  }[]
  skipped_details: { subject_id: string; reason: string }[]
}

// ─── Subject Override Types ─────────────────────────────────────────

export interface SubjectOverride {
  id: string
  subject_id: string
  subject_name: string
  override_type: 'add' | 'exclude'
  reason: string
  created_by: string | null
  created_at: string
}

export interface SubjectOverridesResponse {
  section_id: string
  section_name: string
  has_overrides: boolean
  overrides: SubjectOverride[]
  effective_subjects: { id: string; name: string; code: string }[]
}

export interface SubjectOverrideCreatePayload {
  subject_id: string
  override_type: 'add' | 'exclude'
  reason?: string
}

export interface StudentSelfProfile {
  id: string
  first_name: string
  last_name: string
  email: string
  admission_number: string
  roll_number: string
  gender: string
  date_of_birth: string
  blood_group: string
  admission_date: string
  created_at: string
  grade_name: string
  section_name: string
  academic_year_name: string
  phone: string
  address_line1: string
  address_line2: string
  city: string
  state: string
  postal_code: string
  guardians: Array<{ name: string; relation: string; phone: string; occupation: string; is_primary: boolean }>
}

export interface StudentSelfUpdatePayload {
  phone?: string
  address_line1?: string
  address_line2?: string
  city?: string
  state?: string
  postal_code?: string
}

class AcademicsService {
  // Academic Years
  async getAcademicYears(params?: {
    is_current?: boolean
    is_active?: boolean
  }): Promise<PaginatedResponse<AcademicYear>> {
    const response = await axios.get(`${API_BASE_URL}/academics/academic-years/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getCurrentAcademicYear(): Promise<AcademicYear> {
    const response = await axios.get(`${API_BASE_URL}/academics/academic-years/current/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createAcademicYear(data: Partial<AcademicYear>): Promise<AcademicYear> {
    const response = await axios.post(`${API_BASE_URL}/academics/academic-years/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Students
  async getStudents(params?: {
    current_section?: string  // UUID
    academic_year?: string  // UUID
    status?: string
    gender?: string
    search?: string
    /** 'true': RTE admissions only (administrators and the office) */
    rte?: string
    page?: number
  }): Promise<PaginatedResponse<Student>> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getStudent(id: string): Promise<Student> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  /** The signed-in student's own profile (students cannot use the staff student endpoints). */
  async getMyStudentProfile(): Promise<StudentSelfProfile> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/me/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  /** A student may change only their phone and address. */
  async updateMyStudentProfile(data: StudentSelfUpdatePayload): Promise<StudentSelfProfile> {
    const response = await axios.patch(`${API_BASE_URL}/academics/students/me/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createStudent(data: StudentCreatePayload): Promise<StudentCreateResponse> {
    const response = await axios.post(`${API_BASE_URL}/academics/students/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateStudent(id: string, data: StudentUpdatePayload): Promise<Student> {
    const response = await axios.patch(`${API_BASE_URL}/academics/students/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteStudent(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/students/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  async resetStudentPassword(id: string): Promise<{ message: string; username: string; password: string; must_change_password: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/academics/students/${id}/reset-password/`, {}, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async uploadStudentPhoto(studentId: string, file: File, academicYearId?: string): Promise<StudentPhoto> {
    const formData = new FormData()
    formData.append('image', file)
    if (academicYearId) {
      formData.append('academic_year_id', academicYearId.toString())
    }

    // Note: Do NOT set Content-Type header manually for FormData
    // Axios will automatically set it with the correct boundary
    const response = await axios.post(
      `${API_BASE_URL}/academics/students/${studentId}/upload-photo/`,
      formData,
      {
        headers: getAuthHeaders()
      }
    )
    return response.data
  }

  async getStudentPhotos(studentId: string): Promise<{ count: number; photos: StudentPhoto[] }> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/${studentId}/photos/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async getStudentsBySection(sectionId: string): Promise<Student[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/`, {
      headers: getAuthHeaders(),
      params: { current_section: sectionId }
    })
    // The API returns paginated results, extract just the results
    return response.data.results || response.data
  }

  // Student Admission with Parent Linking
  async admitStudent(data: AdmissionPayload): Promise<AdmissionResponse> {
    const response = await axios.post(`${API_BASE_URL}/academics/admissions/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Get parents for linking (school-scoped Parent records; id is the Parent UUID)
  async getParentsForLinking(search?: string): Promise<{
    id: string
    name: string
    phone: string
    email?: string
    children_count: number
  }[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/parents/`, {
      headers: getAuthHeaders(),
      params: { search, is_active: true }
    })
    const rows = response.data.results ?? response.data
    return rows.map((p: {
      id: string
      full_name?: string
      first_name: string
      last_name: string
      phone: string
      email?: string
      student_names?: string[]
    }) => ({
      id: p.id,
      name: p.full_name ?? `${p.first_name} ${p.last_name}`.trim(),
      phone: p.phone,
      email: p.email || undefined,
      children_count: p.student_names?.length ?? 0,
    }))
  }

  // Grades
  async getGrades(params?: {
    academic_year?: string
    number?: number
    search?: string
    ordering?: string
    page?: number
  }): Promise<PaginatedResponse<Grade>> {
    const response = await axios.get(`${API_BASE_URL}/academics/grades/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getGrade(id: string): Promise<Grade> {
    const response = await axios.get(`${API_BASE_URL}/academics/grades/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createGrade(data: GradeCreatePayload): Promise<Grade> {
    const response = await axios.post(`${API_BASE_URL}/academics/grades/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateGrade(id: string, data: GradeUpdatePayload): Promise<Grade> {
    const response = await axios.patch(`${API_BASE_URL}/academics/grades/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteGrade(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/grades/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  // Sections
  async getSections(params?: {
    grade?: string
    academic_year?: string
    is_active?: boolean
    search?: string
    ordering?: string
    page?: number
  }): Promise<PaginatedResponse<Section>> {
    const response = await axios.get(`${API_BASE_URL}/academics/sections/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getSection(id: string): Promise<Section> {
    const response = await axios.get(`${API_BASE_URL}/academics/sections/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createSection(data: SectionCreatePayload): Promise<Section> {
    const response = await axios.post(`${API_BASE_URL}/academics/sections/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateSection(id: string, data: SectionUpdatePayload): Promise<Section> {
    const response = await axios.patch(`${API_BASE_URL}/academics/sections/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteSection(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/sections/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  // Subjects (for grade management)
  async getSubjects(params?: {
    grade?: string
    is_active?: boolean
    search?: string
  }): Promise<PaginatedResponse<Subject>> {
    const response = await axios.get(`${API_BASE_URL}/academics/subjects/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  // Grade Types (admin-configurable grade definitions)
  async getGradeTypes(params?: {
    category?: GradeCategory
    is_active?: boolean
    search?: string
    ordering?: string
  }): Promise<PaginatedResponse<GradeType>> {
    const response = await axios.get(`${API_BASE_URL}/academics/grade-types/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getGradeType(id: string): Promise<GradeType> {
    const response = await axios.get(`${API_BASE_URL}/academics/grade-types/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createGradeType(data: GradeTypeCreatePayload): Promise<GradeType> {
    const response = await axios.post(`${API_BASE_URL}/academics/grade-types/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateGradeType(id: string, data: GradeTypeUpdatePayload): Promise<GradeType> {
    const response = await axios.patch(`${API_BASE_URL}/academics/grade-types/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteGradeType(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/grade-types/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  async getGradeTypeCategories(): Promise<GradeTypeCategories> {
    const response = await axios.get(`${API_BASE_URL}/academics/grade-types/categories/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async initializeDefaultGradeTypes(): Promise<{ message: string; created_count: number; grade_types: GradeType[] }> {
    const response = await axios.post(`${API_BASE_URL}/academics/grade-types/initialize_defaults/`, {}, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Room Layouts
  async getRoomLayouts(params?: {
    is_active?: boolean
    search?: string
    ordering?: string
  }): Promise<PaginatedResponse<RoomLayout>> {
    const response = await axios.get(`${API_BASE_URL}/academics/room-layouts/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getRoomLayout(id: string): Promise<RoomLayout> {
    const response = await axios.get(`${API_BASE_URL}/academics/room-layouts/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createRoomLayout(data: RoomLayoutCreatePayload): Promise<RoomLayout> {
    const response = await axios.post(`${API_BASE_URL}/academics/room-layouts/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateRoomLayout(id: string, data: RoomLayoutUpdatePayload): Promise<RoomLayout> {
    const response = await axios.patch(`${API_BASE_URL}/academics/room-layouts/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteRoomLayout(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/room-layouts/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  async duplicateRoomLayout(id: string, name?: string): Promise<RoomLayout> {
    const response = await axios.post(`${API_BASE_URL}/academics/room-layouts/${id}/duplicate/`, { name }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Seating
  async getSectionSeating(sectionId: string): Promise<SectionSeatingResponse> {
    const response = await axios.get(`${API_BASE_URL}/academics/sections/${sectionId}/seating/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async autoAssignSeating(sectionId: string, constraints?: AutoAssignConstraints): Promise<AutoAssignResponse> {
    const body: Record<string, unknown> = { section_id: sectionId }
    if (constraints) {
      body.constraints = constraints
    }
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/auto-assign/`, body, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async swapSeats(assignmentId1: string, assignmentId2: string): Promise<{
    message: string
    assignment_1: SeatingAssignment
    assignment_2: SeatingAssignment
  }> {
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/swap/`, {
      assignment_id_1: assignmentId1,
      assignment_id_2: assignmentId2
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async clearSeating(sectionId: string): Promise<{ message: string; count: number }> {
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/clear/`, {
      section_id: sectionId
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async assignStudentToSeat(
    sectionId: string,
    studentId: string,
    deskId: string,
    position: number
  ): Promise<{ message: string; assignment: SeatingAssignment }> {
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/assign/`, {
      section_id: sectionId,
      student_id: studentId,
      desk_id: deskId,
      position,
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async unassignStudent(assignmentId: string): Promise<{ message: string }> {
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/unassign/`, {
      assignment_id: assignmentId
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async moveStudent(
    assignmentId: string,
    deskId: string,
    position: number
  ): Promise<{ message: string; assignment: SeatingAssignment }> {
    const response = await axios.post(`${API_BASE_URL}/academics/seating-assignments/move/`, {
      assignment_id: assignmentId,
      desk_id: deskId,
      position,
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Subject Teacher CRUD
  async getSubjectTeachers(params?: SubjectTeacherFilters): Promise<PaginatedResponse<SubjectTeacher>> {
    const response = await axios.get(`${API_BASE_URL}/academics/subject-teachers/`, {
      params,
      headers: getAuthHeaders()
    })
    return response.data
  }

  async getSubjectTeacher(id: string): Promise<SubjectTeacher> {
    const response = await axios.get(`${API_BASE_URL}/academics/subject-teachers/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createSubjectTeacher(data: SubjectTeacherCreate): Promise<SubjectTeacher> {
    const response = await axios.post(`${API_BASE_URL}/academics/subject-teachers/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateSubjectTeacher(id: string, data: Partial<SubjectTeacherCreate>): Promise<SubjectTeacher> {
    const response = await axios.patch(`${API_BASE_URL}/academics/subject-teachers/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteSubjectTeacher(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/subject-teachers/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  async assignClassTeacher(sectionId: string, classTeacherId: string | null): Promise<{ message: string; section: Section }> {
    const response = await axios.post(`${API_BASE_URL}/academics/sections/${sectionId}/assign-class-teacher/`, {
      class_teacher_id: classTeacherId
    }, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // ─── Allocation (Grade pool → Sections) ─────────────────────────────

  async getPoolStudents(gradeId: string): Promise<PoolStudentsResponse> {
    const response = await axios.get(`${API_BASE_URL}/academics/grades/${gradeId}/pool-students/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async getAllocationPreview(
    gradeId: string,
    constraints?: AllocationConstraints,
    studentIds?: string[] | null
  ): Promise<AllocationPreviewResponse> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/grades/${gradeId}/allocation-preview/`,
      { constraints, student_ids: studentIds ?? null },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async commitAllocation(
    gradeId: string,
    payload: AllocationCommitPayload
  ): Promise<AllocationCommitResponse> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/grades/${gradeId}/allocation-commit/`,
      payload,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ─── Exam Bulk Create ────────────────────────────────────────────────

  async createGradeExams(
    gradeId: string,
    payload: ExamBulkCreatePayload
  ): Promise<ExamBulkCreateResponse> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/grades/${gradeId}/create-exams/`,
      payload,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ─── Subject Overrides ───────────────────────────────────────────────

  async getSubjectOverrides(sectionId: string): Promise<SubjectOverridesResponse> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/sections/${sectionId}/subject-overrides/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async addSubjectOverride(
    sectionId: string,
    payload: SubjectOverrideCreatePayload
  ): Promise<{ id: string; subject_name: string; override_type: string; message: string }> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/sections/${sectionId}/subject-overrides/`,
      payload,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async removeSubjectOverride(
    sectionId: string,
    overrideId: string
  ): Promise<{ message: string }> {
    const response = await axios.delete(
      `${API_BASE_URL}/academics/sections/${sectionId}/subject-overrides/${overrideId}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

}

export const academicsService = new AcademicsService()
