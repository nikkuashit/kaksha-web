/**
 * Message template map for the platform owner (kaksha-api, /notifications/hub/templates/).
 *
 *   GET   templates/?status=&channel=&language=&event_type=&search=&page_size=   `results` + `summary`
 *   PATCH templates/<id>/   {provider_template_name, provider_template_id, dlt_template_id, approval_status, notes}
 *                           400 when approving without the id the channel needs; the text itself is read-only.
 *   POST  templates/sync/   creates the missing rows from the code's catalog -> {created, updated, unchanged}
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/notifications/hub/templates`
const ALL = 200

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type TemplateChannel = 'whatsapp' | 'sms' | 'voice'
export type TemplateStatus = 'draft' | 'submitted' | 'approved' | 'rejected'
export const TEMPLATE_STATUSES: TemplateStatus[] = ['draft', 'submitted', 'approved', 'rejected']
export const TEMPLATE_CHANNELS: TemplateChannel[] = ['whatsapp', 'sms', 'voice']

export interface MessageTemplate {
  id: string
  event_type: string
  event_label: string
  channel: TemplateChannel
  language: string
  approval_status: TemplateStatus
  body: string
  variables: string[]
  provider_template_name: string
  provider_template_id: string
  dlt_template_id: string
  notes: string
  sendable: boolean
}

export interface TemplateSummary {
  total: number
  by_status: Record<TemplateStatus, number>
  incomplete_approved: number
}

export interface TemplateFilters {
  status?: string
  channel?: string
  language?: string
  search?: string
}

export type TemplateUpdate = Partial<
  Pick<MessageTemplate, 'provider_template_name' | 'provider_template_id' | 'dlt_template_id' | 'approval_status' | 'notes'>
>

export const templatesApi = {
  async list(filters: TemplateFilters = {}): Promise<{ rows: MessageTemplate[]; summary: TemplateSummary }> {
    const params: Record<string, string | number> = { page_size: ALL }
    for (const [key, value] of Object.entries(filters)) {
      if (value) {
        params[key] = value
      }
    }
    const { data } = await axios.get(`${BASE}/`, { headers: headers(), params })
    return { rows: data.results as MessageTemplate[], summary: data.summary as TemplateSummary }
  },

  async update(id: string, body: TemplateUpdate): Promise<MessageTemplate> {
    const { data } = await axios.patch(`${BASE}/${id}/`, body, { headers: headers() })
    return data as MessageTemplate
  },

  async sync(): Promise<{ created: number; updated: number; unchanged: number }> {
    const { data } = await axios.post(`${BASE}/sync/`, {}, { headers: headers() })
    return data
  },
}
