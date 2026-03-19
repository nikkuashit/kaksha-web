import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

// Helper to get auth headers
function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Types
export interface AcademicYear {
  id: number
  name: string
  start_date: string
  end_date: string
  is_current: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Class {
  id: number
  name: string
  grade: number
  section: string
  capacity?: number
  class_teacher?: number
  class_teacher_name?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface StudentCredentials {
  username: string
  password: string
}

export interface Student {
  id: number
  first_name: string
  last_name: string
  email?: string
  admission_number: string
  roll_number?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  current_class?: number
  current_class_name?: string
  academic_year?: number
  academic_year_name?: string
  status: 'active' | 'inactive' | 'graduated' | 'transferred'
  phone?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  user_profile?: number
  user_credentials?: StudentCredentials
  created_at: string
  updated_at: string
}

export interface StudentCreatePayload {
  first_name: string
  last_name: string
  email?: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  current_class?: number
  academic_year?: number
  phone?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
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
  current_class: number
  academic_year?: number
  phone?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  // Parent info
  create_parent_account?: boolean
  parent_info?: ParentInfo
  link_existing_parent?: number
}

export interface ParentCredentials {
  username: string
  password: string
  name: string
  phone: string
}

export interface AdmissionResponse {
  success: boolean
  message: string
  student: Student
  student_credentials: StudentCredentials
  parent_created: boolean
  parent_credentials?: ParentCredentials
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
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

  // Classes
  async getClasses(params?: {
    grade?: number
    section?: string
    is_active?: boolean
    search?: string
  }): Promise<PaginatedResponse<Class>> {
    const response = await axios.get(`${API_BASE_URL}/academics/classes/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getClass(id: number): Promise<Class> {
    const response = await axios.get(`${API_BASE_URL}/academics/classes/${id}/`, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async createClass(data: Partial<Class>): Promise<Class> {
    const response = await axios.post(`${API_BASE_URL}/academics/classes/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async updateClass(id: number, data: Partial<Class>): Promise<Class> {
    const response = await axios.patch(`${API_BASE_URL}/academics/classes/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Students
  async getStudents(params?: {
    current_class?: number
    academic_year?: number
    status?: string
    gender?: string
    search?: string
    page?: number
  }): Promise<PaginatedResponse<Student>> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/`, {
      headers: getAuthHeaders(),
      params
    })
    return response.data
  }

  async getStudent(id: number): Promise<Student> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/${id}/`, {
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

  async updateStudent(id: number, data: StudentUpdatePayload): Promise<Student> {
    const response = await axios.patch(`${API_BASE_URL}/academics/students/${id}/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async deleteStudent(id: number): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/students/${id}/`, {
      headers: getAuthHeaders()
    })
  }

  async resetStudentPassword(id: number): Promise<{ message: string; username: string; password: string; must_change_password: boolean }> {
    const response = await axios.post(`${API_BASE_URL}/academics/students/${id}/reset-password/`, {}, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  async getStudentsByClass(classId: number): Promise<Student[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/students/by_class/`, {
      headers: getAuthHeaders(),
      params: { class_id: classId }
    })
    return response.data
  }

  // Student Admission with Parent Linking
  async admitStudent(data: AdmissionPayload): Promise<AdmissionResponse> {
    const response = await axios.post(`${API_BASE_URL}/academics/students/admit/`, data, {
      headers: getAuthHeaders()
    })
    return response.data
  }

  // Get parents for linking
  async getParentsForLinking(search?: string): Promise<{
    id: number
    name: string
    phone: string
    email?: string
    children_count: number
  }[]> {
    const response = await axios.get(`${API_BASE_URL}/accounts/parents/`, {
      headers: getAuthHeaders(),
      params: { search }
    })
    return response.data
  }

  // Upload student photo
  async uploadStudentPhoto(data: {
    studentId: number
    academicYearId: number
    file: File
  }): Promise<{
    id: number
    student: number
    image: string
    status: 'pending' | 'approved' | 'rejected'
    uploaded_at: string
  }> {
    const formData = new FormData()
    formData.append('student', data.studentId.toString())
    formData.append('academic_year', data.academicYearId.toString())
    formData.append('image', data.file)

    const response = await axios.post(`${API_BASE_URL}/academics/student-photos/`, formData, {
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }
}

export const academicsService = new AcademicsService()
