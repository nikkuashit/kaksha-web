/**
 * Student health API (/health/...). Children's health data: never log values,
 * never cache to localStorage.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type AllergySeverity = 'mild' | 'moderate' | 'severe'
export const SEVERITIES: AllergySeverity[] = ['mild', 'moderate', 'severe']

export interface Allergy { name: string; severity: AllergySeverity; reaction: string; note: string }
export interface Condition { name: string; note: string; alert: boolean }
export interface Medication { name: string; dose: string; timing: string; note: string }

export const MAX_LIST_ITEMS = 20

/** Fields a parent may edit (and the admin may edit too). */
export interface HealthFormValues {
  allergies: Allergy[]
  conditions: Condition[]
  regular_medication: Medication[]
  dietary_notes: string
  vision_hearing_notes: string
  emergency_doctor_name: string
  emergency_doctor_phone: string
  preferred_hospital: string
  insurance_note: string
  emergency_instructions: string
  parent_consent_to_treat: boolean
}

export interface HealthStatus {
  has_record: boolean
  blood_group: string
  verified: boolean
  verified_at: string | null
  submitted_by_parent: boolean
  last_parent_update_at: string | null
  needs_verification: boolean
}

export type ParentHealthRecord = HealthFormValues & HealthStatus & { student_id: string }
export type AdminHealthRecord = ParentHealthRecord & {
  notes_for_staff: string
  verified_by_name: string
  consent_recorded_on: string | null
}

export interface Vaccination {
  id: string
  vaccine_name: string
  dose_number: number
  date_given: string | null
  due_date: string | null
  next_due_date?: string | null
  note: string
}
/** The only vaccination fields a parent screen uses (notes and anything else are dropped). */
export type ParentVaccination = Pick<Vaccination, 'id' | 'vaccine_name' | 'dose_number' | 'date_given' | 'due_date'> & {
  next_due_date: string | null
}
export type VaccinationStatus = 'done' | 'overdue' | 'due_soon' | 'upcoming'
export const DUE_SOON_DAYS = 30

/**
 * Status of one record. A dose already given is 'done' unless a next dose is due
 * (then overdue / due_soon / done). A dose not yet given follows its due_date.
 * `today` is an ISO date (yyyy-mm-dd) so this stays timezone-free.
 */
export function vaccinationStatus(v: Pick<Vaccination, 'date_given' | 'due_date' | 'next_due_date'>, today: string): VaccinationStatus {
  const due = v.date_given ? (v.next_due_date ?? null) : v.due_date
  if (!due) {return v.date_given ? 'done' : 'upcoming'}
  if (due < today) {return 'overdue'}
  const limit = new Date(`${today}T00:00:00Z`)
  limit.setUTCDate(limit.getUTCDate() + DUE_SOON_DAYS)
  if (due <= limit.toISOString().slice(0, 10)) {return 'due_soon'}
  return v.date_given ? 'done' : 'upcoming'
}

export interface SickBayVisit {
  id: string
  visited_at: string
  complaint: string
  action_taken: string
  parent_informed: boolean
}

export interface TeacherHealthSummary {
  severe_allergies: { name: string; reaction: string }[]
  conditions_needing_action: { name: string; note: string }[]
  emergency_instructions: string
  emergency_doctor_name: string
  emergency_doctor_phone: string
  parent_consent_to_treat: boolean
}

export interface HealthOverview {
  students_total: number
  records_missing: number
  unverified_parent_submissions: number
  students_with_severe_allergies: number
  overdue_vaccinations: number
}

export const EMPTY_FORM: HealthFormValues = {
  allergies: [], conditions: [], regular_medication: [], dietary_notes: '',
  vision_hearing_notes: '', emergency_doctor_name: '', emergency_doctor_phone: '',
  preferred_hospital: '', insurance_note: '', emergency_instructions: '',
  parent_consent_to_treat: false,
}

const PHONE_RE = /^\+?[0-9][0-9 \-()]{5,18}$/

/** Client-side check mirroring the API rules. Returns field -> message. */
export function validateHealthForm(v: HealthFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  if (v.allergies.length > MAX_LIST_ITEMS) {errors.allergies = `At most ${MAX_LIST_ITEMS} allergies.`}
  if (v.conditions.length > MAX_LIST_ITEMS) {errors.conditions = `At most ${MAX_LIST_ITEMS} conditions.`}
  if (v.regular_medication.length > MAX_LIST_ITEMS) {errors.regular_medication = `At most ${MAX_LIST_ITEMS} medicines.`}
  if (v.allergies.some((a) => !a.name.trim())) {errors.allergies = 'Every allergy needs a name.'}
  if (v.conditions.some((c) => !c.name.trim())) {errors.conditions = 'Every condition needs a name.'}
  if (v.regular_medication.some((m) => !m.name.trim())) {errors.regular_medication = 'Every medicine needs a name.'}
  const phone = v.emergency_doctor_phone.trim()
  if (phone && !PHONE_RE.test(phone)) {errors.emergency_doctor_phone = 'Enter a valid phone number.'}
  return errors
}

/** Server record -> editable form values (fills gaps so inputs stay controlled). */
export function toFormValues(record: Partial<HealthFormValues> | undefined): HealthFormValues {
  if (!record) {return { ...EMPTY_FORM }}
  return {
    ...EMPTY_FORM,
    ...record,
    allergies: (record.allergies ?? []).map((a) => ({ ...a })),
    conditions: (record.conditions ?? []).map((c) => ({ ...c, alert: Boolean(c.alert) })),
    regular_medication: (record.regular_medication ?? []).map((m) => ({ ...m })),
  }
}

/** A readable message for a failed health request (field errors flattened). */
export function healthErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 403 || status === 404) {return 'You do not have access to this health information.'}
    const data = error.response?.data as Record<string, unknown> | undefined
    if (status === 400 && data && typeof data === 'object') {
      const first = Object.entries(data).find(([k]) => k !== 'code')
      if (first) {
        const [key, val] = first
        const text = Array.isArray(val) ? String(val[0]) : typeof val === 'string' ? val : 'is not valid'
        return `${key.replace(/_/g, ' ')}: ${text}`
      }
    }
  }
  return 'Could not save. Check your connection and try again.'
}

const cfg = () => ({ headers: getAuthHeaders() })
const asList = <T,>(data: unknown): T[] =>
  Array.isArray(data) ? (data as T[]) : ((data as { results?: T[] })?.results ?? [])

export const healthApi = {
  async getRecord(studentId: string): Promise<AdminHealthRecord> {
    return (await axios.get(`${API_BASE_URL}/health/students/${studentId}/record/`, cfg())).data
  },
  async saveRecord(studentId: string, body: Partial<HealthFormValues> & { notes_for_staff?: string }): Promise<AdminHealthRecord> {
    return (await axios.patch(`${API_BASE_URL}/health/students/${studentId}/record/`, body, cfg())).data
  },
  async verify(studentId: string): Promise<AdminHealthRecord> {
    return (await axios.post(`${API_BASE_URL}/health/students/${studentId}/verify/`, {}, cfg())).data
  },
  async getMyChildRecord(studentId: string): Promise<ParentHealthRecord> {
    return (await axios.get(`${API_BASE_URL}/health/my-children/${studentId}/record/`, cfg())).data
  },
  async saveMyChildRecord(studentId: string, body: Partial<HealthFormValues>): Promise<ParentHealthRecord> {
    return (await axios.patch(`${API_BASE_URL}/health/my-children/${studentId}/record/`, body, cfg())).data
  },
  async getSummary(studentId: string): Promise<TeacherHealthSummary> {
    return (await axios.get(`${API_BASE_URL}/health/students/${studentId}/record/`, cfg())).data
  },
  async listVaccinations(studentId: string): Promise<Vaccination[]> {
    return asList((await axios.get(`${API_BASE_URL}/health/students/${studentId}/vaccinations/`, cfg())).data)
  },
  /** Parent view of their own child's immunisations (read-only; 404 for any other child). */
  async myChildVaccinations(studentId: string): Promise<ParentVaccination[]> {
    return asList<Vaccination>((await axios.get(`${API_BASE_URL}/health/students/${studentId}/vaccinations/`, cfg())).data)
      .map(({ id, vaccine_name, dose_number, date_given, due_date, next_due_date }) => (
        { id, vaccine_name, dose_number, date_given, due_date, next_due_date: next_due_date ?? null }))
  },
  async addVaccination(studentId: string, body: Omit<Vaccination, 'id'>): Promise<Vaccination> {
    return (await axios.post(`${API_BASE_URL}/health/students/${studentId}/vaccinations/`, body, cfg())).data
  },
  async deleteVaccination(studentId: string, id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/health/students/${studentId}/vaccinations/`, { ...cfg(), params: { id } })
  },
  async listSickBay(studentId: string): Promise<SickBayVisit[]> {
    return asList((await axios.get(`${API_BASE_URL}/health/students/${studentId}/sickbay/`, cfg())).data)
  },
  async addSickBay(studentId: string, body: Pick<SickBayVisit, 'complaint' | 'action_taken' | 'parent_informed'>): Promise<SickBayVisit> {
    return (await axios.post(`${API_BASE_URL}/health/students/${studentId}/sickbay/`, body, cfg())).data
  },
  async getOverview(): Promise<HealthOverview> {
    return (await axios.get(`${API_BASE_URL}/health/overview/`, cfg())).data
  },
  /** Class emergency list as a file (csv or pdf). */
  async downloadEmergencyList(sectionId: string, format: 'csv' | 'pdf'): Promise<{ blob: Blob; filename: string }> {
    const r = await axios.get<Blob>(`${API_BASE_URL}/health/classes/${sectionId}/emergency-list/`, {
      ...cfg(), params: { format }, responseType: 'blob',
    })
    const disposition = (r.headers as Record<string, unknown> | undefined)?.['content-disposition']
    const m = typeof disposition === 'string' ? /filename="?([^";]+)"?/i.exec(disposition) : null
    return { blob: r.data, filename: m ? m[1] : `emergency-list.${format}` }
  },
}
