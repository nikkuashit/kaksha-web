/**
 * Fee heads, the per-head collection report and the school receipt template.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type FeeHeadKind = 'tuition' | 'admission' | 'exam' | 'transport' | 'uniform' | 'custom'
export const FEE_HEAD_KINDS: FeeHeadKind[] = ['tuition', 'admission', 'exam', 'transport', 'uniform', 'custom']

export interface FeeHead {
  id: string
  name: string
  code: string
  kind: FeeHeadKind
  description: string
  gst_percent: string
  is_refundable: boolean
  receipt_series: string
  is_active: boolean
}
export type FeeHeadInput = Partial<Omit<FeeHead, 'id'>>

export interface HeadCollectionRow {
  fee_head: string | null
  name: string
  code: string
  kind: string
  gst_percent: string
  payments: number
  billed: string
  collected: string
  net_collected: string
  gst_collected: string
  outstanding: string
}
export interface HeadCollectionReport {
  results: HeadCollectionRow[]
  totals: Omit<HeadCollectionRow, 'fee_head' | 'name' | 'code' | 'kind' | 'gst_percent'>
}

export interface ReceiptTemplate {
  header_text: string
  logo_url: string | null
  footer_text: string
  terms: string
  show_head_breakdown: boolean
  numbering_prefix: string
  signatory_name: string
  signatory_title: string
}
export const EMPTY_RECEIPT_TEMPLATE: ReceiptTemplate = {
  header_text: '',
  logo_url: null,
  footer_text: '',
  terms: '',
  show_head_breakdown: true,
  numbering_prefix: 'RCP',
  signatory_name: '',
  signatory_title: '',
}

/** Receipt number the school's prefix produces, e.g. "GVS-20261208-0001". */
export function sampleReceiptNumber(prefix: string, date = new Date()): string {
  const p = (prefix || 'RCP').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 10) || 'RCP'
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `${p}-${ymd}-0001`
}

export const feeHeadsApi = {
  async list(params: { is_active?: boolean } = {}): Promise<FeeHead[]> {
    const r = await axios.get(`${API_BASE_URL}/fees/fee-heads/`, { headers: headers(), params })
    return Array.isArray(r.data) ? r.data : r.data?.results ?? []
  },
  async save(input: FeeHeadInput, id?: string): Promise<FeeHead> {
    const r = id
      ? await axios.patch(`${API_BASE_URL}/fees/fee-heads/${id}/`, input, { headers: headers() })
      : await axios.post(`${API_BASE_URL}/fees/fee-heads/`, input, { headers: headers() })
    return r.data
  },
  async deactivate(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/fees/fee-heads/${id}/`, { headers: headers() })
  },
  async collectionReport(params: { academic_year?: string; from_date?: string; to_date?: string } = {}): Promise<HeadCollectionReport> {
    return (await axios.get(`${API_BASE_URL}/fees/fee-heads/collection_report/`, { headers: headers(), params })).data
  },
  async exportCollectionReport(params: { academic_year?: string; from_date?: string; to_date?: string } = {}): Promise<Blob> {
    return (await axios.get(`${API_BASE_URL}/fees/fee-heads/collection_report/`, {
      headers: headers(), params: { ...params, export: 'csv' }, responseType: 'blob',
    })).data
  },
  async getReceiptTemplate(): Promise<ReceiptTemplate> {
    return (await axios.get(`${API_BASE_URL}/fees/receipt-template/`, { headers: headers() })).data
  },
  async saveReceiptTemplate(t: Partial<ReceiptTemplate>, logo?: File | null): Promise<ReceiptTemplate> {
    const { logo_url: _ignored, ...fields } = t
    void _ignored
    if (logo) {
      const form = new FormData()
      Object.entries(fields).forEach(([k, v]) => form.append(k, String(v ?? '')))
      form.append('logo', logo)
      return (await axios.patch(`${API_BASE_URL}/fees/receipt-template/`, form, { headers: headers() })).data
    }
    return (await axios.patch(`${API_BASE_URL}/fees/receipt-template/`, fields, { headers: headers() })).data
  },
  /** Sample receipt PDF; pass unsaved values to preview them without saving. */
  async sampleReceipt(unsaved?: Partial<ReceiptTemplate>): Promise<Blob> {
    if (unsaved) {
      const { logo_url: _ignored, ...fields } = unsaved
      void _ignored
      return (await axios.post(`${API_BASE_URL}/fees/receipt-template/preview/`, fields, { headers: headers(), responseType: 'blob' })).data
    }
    return (await axios.get(`${API_BASE_URL}/fees/receipt-template/preview/`, { headers: headers(), responseType: 'blob' })).data
  },
}
