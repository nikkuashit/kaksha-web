/** A school administrator's own support requests (kaksha-api, /support/tickets/). */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/support/tickets`

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface SupportTicket {
  id: number
  number: string
  subject: string
  category: string
  status: 'open' | 'pending' | 'solved' | 'closed'
  created_at: string
  updated_at: string
  messages?: { id: number; kind: 'school' | 'staff'; author: string; body: string; created_at: string }[]
}

export interface SchoolLookIn {
  started_at: string
  expires_at: string
  reason: string
  by: string
}

export interface HelpArticle {
  id: number
  title: string
  slug: string
  category: string
  body?: string
}

export const CATEGORIES = ['question', 'bug', 'billing', 'other'] as const

export const supportApi = {
  /** Is Kaksha support looking at this school right now? (school administrators) */
  async lookIns(): Promise<SchoolLookIn[]> {
    const { data } = await axios.get(`${API_BASE_URL}/support/look-in/`, { headers: headers() })
    return data.results
  },
  async help(q?: string): Promise<HelpArticle[]> {
    const { data } = await axios.get(`${API_BASE_URL}/support/help/`, { headers: headers(), params: q ? { q } : {} })
    return data.results
  },
  async helpArticle(slug: string): Promise<HelpArticle> {
    const { data } = await axios.get(`${API_BASE_URL}/support/help/${slug}/`, { headers: headers() })
    return data
  },
  async list(): Promise<SupportTicket[]> {
    const { data } = await axios.get(`${BASE}/`, { headers: headers() })
    return data.results
  },
  async get(id: number): Promise<SupportTicket> {
    const { data } = await axios.get(`${BASE}/${id}/`, { headers: headers() })
    return data
  },
  async create(body: { subject: string; body: string; category: string }): Promise<SupportTicket> {
    const { data } = await axios.post(`${BASE}/`, body, { headers: headers() })
    return data
  },
  async reply(id: number, body: string): Promise<SupportTicket> {
    const { data } = await axios.post(`${BASE}/${id}/reply/`, { body }, { headers: headers() })
    return data
  },
}
