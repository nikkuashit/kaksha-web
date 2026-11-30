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
  SubstitutionApproval,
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
    const response = await axios.get(`${API_BASE_URL}/academics/periods/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getPeriod(id: string): Promise<Period> {
    const response = await axios.get(`${API_BASE_URL}/academics/periods/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createPeriod(data: PeriodCreate): Promise<Period> {
    const response = await axios.post(`${API_BASE_URL}/academics/periods/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updatePeriod(id: string, data: PeriodUpdate): Promise<Period> {
    const response = await axios.patch(`${API_BASE_URL}/academics/periods/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deletePeriod(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/periods/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // TIMETABLE TEMPLATES
  // ===================
  async getTimetableTemplates(filters?: TimetableTemplateFilters): Promise<TimetableTemplate[]> {
    const response = await axios.get(`${API_BASE_URL}/academics/timetable-templates/`, {
      headers: getAuthHeaders(),
      params: filters,
    })
    return response.data.results ?? response.data
  }

  async getTimetableTemplate(id: string): Promise<TimetableTemplate> {
    const response = await axios.get(`${API_BASE_URL}/academics/timetable-templates/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createTimetableTemplate(data: TimetableTemplateCreate): Promise<TimetableTemplate> {
    const response = await axios.post(`${API_BASE_URL}/academics/timetable-templates/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTimetableTemplate(
    id: string,
    data: TimetableTemplateUpdate
  ): Promise<TimetableTemplate> {
    const response = await axios.patch(
      `${API_BASE_URL}/academics/timetable-templates/${id}/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  async deleteTimetableTemplate(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/timetable-templates/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async setDefaultTemplate(id: string): Promise<TimetableTemplate> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/timetable-templates/${id}/set-default/`,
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
    const response = await axios.get(`${API_BASE_URL}/academics/timetable-entries/`, {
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
    const response = await axios.get(`${API_BASE_URL}/academics/timetable-entries/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createTimetableEntry(data: TimetableEntryCreate): Promise<TimetableEntry> {
    const response = await axios.post(`${API_BASE_URL}/academics/timetable-entries/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateTimetableEntry(id: string, data: TimetableEntryUpdate): Promise<TimetableEntry> {
    const response = await axios.patch(`${API_BASE_URL}/academics/timetable-entries/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteTimetableEntry(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/timetable-entries/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async bulkCreateEntries(
    templateId: string,
    entries: BulkTimetableEntry[]
  ): Promise<{ created: number; updated: number }> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/timetable-entries/bulk-create/`,
      {
        template_id: templateId,
        entries,
      },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getSectionTimetable(
    sectionId: string,
    templateId?: string,
    date?: string
  ): Promise<WeeklyTimetable> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/timetable-entries/section-timetable/`,
      {
        headers: getAuthHeaders(),
        params: { section_id: sectionId, template_id: templateId, date },
      }
    )
    return response.data
  }

  async getTeacherSchedule(
    teacherId: string,
    templateId?: string,
    date?: string
  ): Promise<TeacherSchedule> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/timetable-entries/teacher-schedule/`,
      {
        headers: getAuthHeaders(),
        params: { teacher_id: teacherId, template_id: templateId, date },
      }
    )
    return response.data
  }

  // ===================
  // SUBSTITUTIONS
  // ===================
  async getSubstitutions(filters?: SubstitutionFilters): Promise<PaginatedSubstitutions> {
    const response = await axios.get(`${API_BASE_URL}/academics/substitutions/`, {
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
    const response = await axios.get(`${API_BASE_URL}/academics/substitutions/${id}/`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async createSubstitution(data: SubstitutionEntryCreate): Promise<SubstitutionEntry> {
    const response = await axios.post(`${API_BASE_URL}/academics/substitutions/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async updateSubstitution(id: string, data: SubstitutionEntryUpdate): Promise<SubstitutionEntry> {
    const response = await axios.patch(`${API_BASE_URL}/academics/substitutions/${id}/`, data, {
      headers: getAuthHeaders(),
    })
    return response.data
  }

  async deleteSubstitution(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/academics/substitutions/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async approveSubstitution(id: string, data: SubstitutionApproval): Promise<SubstitutionEntry> {
    const response = await axios.post(
      `${API_BASE_URL}/academics/substitutions/${id}/approve/`,
      data,
      {
        headers: getAuthHeaders(),
      }
    )
    return response.data
  }

  // ===================
  // CUSTOM ENDPOINTS
  // ===================
  async getMySchedule(date?: string): Promise<TeacherSchedule> {
    const response = await axios.get(`${API_BASE_URL}/academics/timetable-entries/my-schedule/`, {
      headers: getAuthHeaders(),
      params: { date },
    })
    return response.data
  }

  async getSectionWeekly(sectionId: string, weekStart?: string): Promise<WeeklyTimetable> {
    const response = await axios.get(
      `${API_BASE_URL}/academics/timetable-entries/section-weekly/`,
      {
        headers: getAuthHeaders(),
        params: { section_id: sectionId, week_start: weekStart },
      }
    )
    return response.data
  }
}

export const timetableService = new TimetableService()
export default timetableService
