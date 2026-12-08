/**
 * House system: houses, membership, points ledger, events, leaderboard.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function rows<T>(data: unknown): T[] {
  if (Array.isArray(data)) {return data as T[]}
  const results = (data as { results?: T[] } | null)?.results
  return Array.isArray(results) ? results : []
}

export interface House {
  id: string
  name: string
  colour: string
  motto: string
  house_master: string | null
  house_master_name: string | null
  member_count: number
  total_points: number
  is_active: boolean
}
export type HouseInput = Partial<Pick<House, 'name' | 'colour' | 'motto' | 'house_master' | 'is_active'>>

export interface LeaderboardRow {
  id: string
  name: string
  colour: string
  motto: string
  points: number
  members: number
  rank: number
}

export interface Membership {
  id: string
  student: string
  student_name: string
  admission_number: string
  gender: string
  section_name: string
  house: string
  house_name: string
  house_colour: string
}
export interface UnassignedStudent {
  id: string
  full_name: string
  admission_number: string
  gender: string
  section_name: string
}

export interface PointEntry {
  id: string
  house: string
  house_name: string
  house_colour: string
  points: number
  reason: string
  date: string
  event: string | null
  event_name: string | null
}

export interface EventEntry {
  id: string
  student: string
  student_name: string
  admission_number: string
  house_name: string | null
  position: number | null
}
export interface HouseEvent {
  id: string
  name: string
  event_type: 'sports' | 'cultural' | 'academic' | 'other'
  date: string
  venue: string
  description: string
  points_scheme: Record<string, number>
  participation_points: number
  results_published: boolean
  entry_count: number
  entries: EventEntry[]
}

export interface MyHouseChild {
  student: string
  student_name: string
  house: { id: string; name: string; colour: string; motto: string; points: number; rank: number | null } | null
  recent_points: { points: number; reason: string; date: string }[]
}

/** "1:10, 2:6, 3:3" <-> {"1":10,...}. Invalid pieces are rejected (returns null). */
export function parsePointsScheme(text: string): Record<string, number> | null {
  const scheme: Record<string, number> = {}
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const [pos, pts] = part.split(':').map((x) => x.trim())
    if (!/^\d+$/.test(pos ?? '') || Number(pos) < 1 || !/^-?\d+$/.test(pts ?? '')) {return null}
    scheme[pos as string] = Number(pts)
  }
  return scheme
}
export function formatPointsScheme(scheme: Record<string, number>): string {
  return Object.entries(scheme).sort((a, b) => Number(a[0]) - Number(b[0])).map(([k, v]) => `${k}:${v}`).join(', ')
}

export const housesApi = {
  async listHouses(): Promise<House[]> {
    return rows<House>((await axios.get(`${API_BASE_URL}/houses/houses/`, { headers: headers() })).data)
  },
  async saveHouse(input: HouseInput, id?: string): Promise<House> {
    const r = id
      ? await axios.patch(`${API_BASE_URL}/houses/houses/${id}/`, input, { headers: headers() })
      : await axios.post(`${API_BASE_URL}/houses/houses/`, input, { headers: headers() })
    return r.data
  },
  async deactivateHouse(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/houses/houses/${id}/`, { headers: headers() })
  },
  async leaderboard(params: { from_date?: string; to_date?: string } = {}): Promise<LeaderboardRow[]> {
    return (await axios.get(`${API_BASE_URL}/houses/houses/leaderboard/`, { headers: headers(), params })).data.results ?? []
  },
  async my(): Promise<{ children: MyHouseChild[]; leaderboard: LeaderboardRow[] }> {
    return (await axios.get(`${API_BASE_URL}/houses/houses/my/`, { headers: headers() })).data
  },
  async listMembers(params: { house?: string; grade?: string; section?: string; search?: string } = {}): Promise<Membership[]> {
    return rows<Membership>((await axios.get(`${API_BASE_URL}/houses/memberships/`, { headers: headers(), params })).data)
  },
  async listUnassigned(params: { grade?: string; section?: string } = {}): Promise<{ count: number; results: UnassignedStudent[] }> {
    return (await axios.get(`${API_BASE_URL}/houses/memberships/unassigned/`, { headers: headers(), params })).data
  },
  async assign(house: string, students: string[]): Promise<{ assigned: number }> {
    return (await axios.post(`${API_BASE_URL}/houses/memberships/assign/`, { house, students }, { headers: headers() })).data
  },
  async unassign(students: string[]): Promise<{ unassigned: number }> {
    return (await axios.post(`${API_BASE_URL}/houses/memberships/unassign/`, { students }, { headers: headers() })).data
  },
  async autoAssign(body: { grade?: string; section?: string; by_gender?: boolean; preview?: boolean; seed?: number }): Promise<{ assigned: number; preview: boolean; distribution: Record<string, number> }> {
    return (await axios.post(`${API_BASE_URL}/houses/memberships/auto_assign/`, body, { headers: headers() })).data
  },
  async listPoints(params: { house?: string; from_date?: string; to_date?: string } = {}): Promise<PointEntry[]> {
    return rows<PointEntry>((await axios.get(`${API_BASE_URL}/houses/points/`, { headers: headers(), params })).data)
  },
  async addPoints(body: { house: string; points: number; reason: string; date: string }): Promise<PointEntry> {
    return (await axios.post(`${API_BASE_URL}/houses/points/`, body, { headers: headers() })).data
  },
  async deletePoints(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/houses/points/${id}/`, { headers: headers() })
  },
  async listEvents(): Promise<HouseEvent[]> {
    return rows<HouseEvent>((await axios.get(`${API_BASE_URL}/houses/events/`, { headers: headers() })).data)
  },
  async getEvent(id: string): Promise<HouseEvent> {
    return (await axios.get(`${API_BASE_URL}/houses/events/${id}/`, { headers: headers() })).data
  },
  async saveEvent(input: Partial<Omit<HouseEvent, 'id' | 'entries' | 'entry_count' | 'results_published'>>, id?: string): Promise<HouseEvent> {
    const r = id
      ? await axios.patch(`${API_BASE_URL}/houses/events/${id}/`, input, { headers: headers() })
      : await axios.post(`${API_BASE_URL}/houses/events/`, input, { headers: headers() })
    return r.data
  },
  async addParticipants(id: string, students: string[]): Promise<{ added: number }> {
    return (await axios.post(`${API_BASE_URL}/houses/events/${id}/add_participants/`, { students }, { headers: headers() })).data
  },
  async publishResults(id: string, results: { student: string; position: number | null }[]): Promise<{ total_points: number; students_without_house: string[] }> {
    return (await axios.post(`${API_BASE_URL}/houses/events/${id}/publish_results/`, { results }, { headers: headers() })).data
  },
}
