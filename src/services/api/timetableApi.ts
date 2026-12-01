/**
 * Timetable API Service
 * Handles all timetable/schedule-related API calls
 */

import axios from 'axios'
import type {
  Period,
  PeriodCreate,
  PeriodUpdate,
  PeriodFilters,
  TimetableTemplate,
  TimetableTemplateCreate,
  TimetableTemplateUpdate,
  TimetableTemplateFilters,
  TimetableEntry,
  TimetableEntryCreate,
  TimetableEntryUpdate,
  TimetableEntryFilters,
  BulkTimetableEntry,
  SubstitutionEntry,
  SubstitutionEntryCreate,
  SubstitutionEntryUpdate,
  SubstitutionFilters,
  WeeklyTimetable,
  TeacherSchedule,
  PaginatedPeriods,
  PaginatedTimetableTemplates,
  PaginatedTimetableEntries,
  PaginatedSubstitutions,
  DayOfWeek,
} from '../../types/timetable.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

class TimetableService {
  // ===================
  // PERIODS
  // ===================
  async getPeriods(filters?: PeriodFilters): Promise<Period[]> {
    const response = await axios.get(`${API_BASE_URL}/timetable/periods/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getPeriod(id: string): Promise<Period> {
    const response = await axios.get(`${API_BASE_URL}/timetable/periods/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createPeriod(data: PeriodCreate): Promise<Period> {
    const response = await axios.post(`${API_BASE_URL}/timetable/periods/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updatePeriod(id: string, data: PeriodUpdate): Promise<Period> {
    const response = await axios.patch(`${API_BASE_URL}/timetable/periods/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deletePeriod(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/timetable/periods/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // TIMETABLE TEMPLATES
  // ===================
  async getTimetableTemplates(filters?: TimetableTemplateFilters): Promise<TimetableTemplate[]> {
    const response = await axios.get(`${API_BASE_URL}/timetable/templates/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getTimetableTemplate(id: string): Promise<TimetableTemplate> {
    const response = await axios.get(`${API_BASE_URL}/timetable/templates/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createTimetableTemplate(data: TimetableTemplateCreate): Promise<TimetableTemplate> {
    const response = await axios.post(`${API_BASE_URL}/timetable/templates/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTimetableTemplate(
    id: string,
    data: TimetableTemplateUpdate
  ): Promise<TimetableTemplate> {
    const response = await axios.patch(
      `${API_BASE_URL}/timetable/templates/${id}/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  async deleteTimetableTemplate(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/timetable/templates/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async setDefaultTemplate(id: string): Promise<TimetableTemplate> {
    const response = await axios.post(
      `${API_BASE_URL}/timetable/templates/${id}/set_default/`,
      {},
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  // ===================
  // TIMETABLE ENTRIES
  // ===================
  async getTimetableEntries(filters?: TimetableEntryFilters): Promise<PaginatedTimetableEntries> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getTimetableEntry(id: string): Promise<TimetableEntry> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createTimetableEntry(data: TimetableEntryCreate): Promise<TimetableEntry> {
    const response = await axios.post(`${API_BASE_URL}/timetable/entries/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTimetableEntry(id: string, data: TimetableEntryUpdate): Promise<TimetableEntry> {
    const response = await axios.patch(`${API_BASE_URL}/timetable/entries/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteTimetableEntry(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/timetable/entries/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  /** API takes {entries:[{template, section, ...}]} and returns the created entries. */
  async bulkCreateEntries(
    templateId: string,
    entries: BulkTimetableEntry[]
  ): Promise<TimetableEntry[]> {
    const response = await axios.post(
      `${API_BASE_URL}/timetable/entries/bulk_create/`,
      { entries: entries.map((entry) => ({ ...entry, template: templateId })) },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  /** Entries of one section (default template of its year unless templateId given). */
  async getSectionTimetable(
    sectionId: string,
    templateId?: string,
    dayOfWeek?: DayOfWeek
  ): Promise<TimetableEntry[]> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/section_timetable/`, {
      headers: getAuthHeaders(),
      params: { section: sectionId, template: templateId, day_of_week: dayOfWeek },
    })
    return response.data
  }

  async getTeacherSchedule(teacherId: string, templateId?: string): Promise<TeacherSchedule> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/teacher_schedule/`, {
      headers: getAuthHeaders(),
      params: { teacher: teacherId, template: templateId },
    })
    return response.data
  }

  // ===================
  // SUBSTITUTIONS
  // ===================
  async getSubstitutions(filters?: SubstitutionFilters): Promise<PaginatedSubstitutions> {
    const response = await axios.get(`${API_BASE_URL}/timetable/substitutions/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    // Handle both paginated and array responses
    if (Array.isArray(response.data)) {
      return {
        count: response.data.length,
        next: null,
        previous: null,
        results: response.data,
      }
    }
    return response.data
  }

  async getSubstitution(id: string): Promise<SubstitutionEntry> {
    const response = await axios.get(`${API_BASE_URL}/timetable/substitutions/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createSubstitution(data: SubstitutionEntryCreate): Promise<SubstitutionEntry> {
    const response = await axios.post(`${API_BASE_URL}/timetable/substitutions/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateSubstitution(id: string, data: SubstitutionEntryUpdate): Promise<SubstitutionEntry> {
    const response = await axios.patch(`${API_BASE_URL}/timetable/substitutions/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteSubstitution(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/timetable/substitutions/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  /** Approve has no body: it only moves pending -> approved (admin only). */
  async approveSubstitution(id: string): Promise<SubstitutionEntry> {
    const response = await axios.post(
      `${API_BASE_URL}/timetable/substitutions/${id}/approve/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async completeSubstitution(id: string): Promise<SubstitutionEntry> {
    const response = await axios.post(
      `${API_BASE_URL}/timetable/substitutions/${id}/complete/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async cancelSubstitution(id: string): Promise<SubstitutionEntry> {
    const response = await axios.post(
      `${API_BASE_URL}/timetable/substitutions/${id}/cancel/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // CUSTOM ENDPOINTS
  // ===================
  async getMySchedule(): Promise<TeacherSchedule> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/my_schedule/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  /** Student: own section. Parent: pass the linked child's student id. */
  async getMySectionWeekly(studentId?: string): Promise<WeeklyTimetable> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/my_section_weekly/`, {
      headers: getAuthHeaders(),
      params: { student: studentId },
    })
    return response.data
  }

  async getSectionWeekly(sectionId: string, templateId?: string): Promise<WeeklyTimetable> {
    const response = await axios.get(`${API_BASE_URL}/timetable/entries/section_weekly/`, {
      headers: getAuthHeaders(),
      params: { section: sectionId, template: templateId },
    })
    return response.data
  }
}

export const timetableService = new TimetableService()
export default timetableService
