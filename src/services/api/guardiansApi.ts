/**
 * Guardian safety API: per student-guardian flags, call order, end/restore, restriction notes
 * and the gate-staff pickup summary. Endpoints: /academics/students/<id>/guardians/ and
 * /academics/students/<id>/pickup-summary/. Reads: school staff + admin. Writes: school admin.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const base = (studentId: string) => `${API_BASE_URL}/academics/students/${studentId}`
const cfg = () => ({ headers: authHeaders() })

export interface Guardian {
  /** The student-guardian link id */
  id: string
  /** The parent (guardian) id used in URLs */
  guardian_id: string
  name: string
  relation: string
  phone: string
  alternate_phone: string
  email: string
  is_primary: boolean
  can_pickup: boolean
  is_emergency_contact: boolean
  /** Not sent to teachers (the API removes it). */
  has_custody?: boolean
  /** True when phone and e-mail arrive masked: use revealContact for the real values. */
  contact_masked?: boolean
  lives_with: boolean
  portal_access: boolean
  priority: number
  end_date: string | null
  is_ended: boolean
  restriction_note: string
  restriction_expires_on: string | null
  restriction_active: boolean
}

export type GuardianFlags = Partial<
  Pick<Guardian, 'is_primary' | 'can_pickup' | 'is_emergency_contact' | 'has_custody' | 'lives_with' | 'portal_access' | 'priority'>
>

export interface GuardianList {
  student: string
  count: number
  results: Guardian[]
}

export interface PickupPerson {
  guardian_id: string
  name: string
  relation: string
  phone: string
  alternate_phone: string
  priority: number
  is_primary: boolean
  restriction: string | null
  restriction_expires_on: string | null
}

export interface PickupSummary {
  student: { id: string; name: string; admission_number: string; section: string | null }
  count: number
  authorised: PickupPerson[]
}

export const FLAG_LABELS: Record<
  'can_pickup' | 'is_emergency_contact' | 'has_custody' | 'lives_with' | 'portal_access' | 'is_primary',
  string
> = {
  is_primary: 'Primary',
  can_pickup: 'Can pick up',
  is_emergency_contact: 'Emergency contact',
  has_custody: 'Custody',
  lives_with: 'Lives with',
  portal_access: 'Portal access',
}

export interface RevealedContact {
  phone: string
  alternate_phone: string
  email: string
}

export const guardiansService = {
  /** Real phone numbers and e-mail of one guardian (audited and rate-limited on the server). */
  async revealContact(guardianId: string): Promise<RevealedContact> {
    const { data } = await axios.post<RevealedContact>(`${API_BASE_URL}/academics/parents/${guardianId}/reveal-contact/`, {}, cfg())
    return data
  },

  async list(studentId: string, includeEnded = false): Promise<GuardianList> {
    const { data } = await axios.get<GuardianList>(`${base(studentId)}/guardians/`, {
      ...cfg(),
      params: includeEnded ? { include_ended: 1 } : undefined,
    })
    return data
  },

  async updateFlags(studentId: string, guardianId: string, flags: GuardianFlags): Promise<Guardian> {
    const { data } = await axios.patch<Guardian>(`${base(studentId)}/guardians/${guardianId}/`, flags, cfg())
    return data
  },

  /** `guardianIds` is the full desired order (parent ids). */
  async reorder(studentId: string, guardianIds: string[]): Promise<GuardianList> {
    const { data } = await axios.post<GuardianList>(
      `${base(studentId)}/guardians/reorder/`,
      { guardian_ids: guardianIds },
      cfg()
    )
    return data
  },

  async end(studentId: string, guardianId: string, endDate?: string): Promise<Guardian> {
    const { data } = await axios.post<Guardian>(
      `${base(studentId)}/guardians/${guardianId}/end/`,
      endDate ? { end_date: endDate } : {},
      cfg()
    )
    return data
  },

  async restore(studentId: string, guardianId: string): Promise<Guardian> {
    const { data } = await axios.post<Guardian>(`${base(studentId)}/guardians/${guardianId}/restore/`, {}, cfg())
    return data
  },

  async setRestriction(
    studentId: string,
    guardianId: string,
    note: string,
    expiresOn?: string | null
  ): Promise<Guardian> {
    const { data } = await axios.put<Guardian>(
      `${base(studentId)}/guardians/${guardianId}/restriction/`,
      { note, expires_on: expiresOn === '' ? null : (expiresOn ?? null) },
      cfg()
    )
    return data
  },

  async clearRestriction(studentId: string, guardianId: string): Promise<Guardian> {
    const { data } = await axios.delete<Guardian>(`${base(studentId)}/guardians/${guardianId}/restriction/`, cfg())
    return data
  },

  async pickupSummary(studentId: string): Promise<PickupSummary> {
    const { data } = await axios.get<PickupSummary>(`${base(studentId)}/pickup-summary/`, cfg())
    return data
  },
}

/** Move one item up or down, returning a new array (for the up/down reorder buttons). */
export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items
  }
  const next = items.slice()
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved)
  return next
}

export function guardianErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 403) {return 'Only a school administrator can change guardian details.'}
    if (status === 404) {return 'This guardian or student could not be found.'}
    const data = error.response?.data as Record<string, unknown> | undefined
    if (status === 400 && data && typeof data === 'object') {
      const first = Object.values(data)[0]
      const text = Array.isArray(first) ? first[0] : first
      if (typeof text === 'string') {return text}
    }
  }
  return 'Something went wrong. Please try again.'
}
