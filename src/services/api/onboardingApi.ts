/**
 * Org onboarding data import API (workbook / CSV templates, validate, chunked commit).
 * Endpoints live under /onboarding/ and are school-admin only.
 */
import axios from 'axios'
import { importErrorMessage, saveBlob } from './studentImportApi'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/onboarding`

export { saveBlob }
export const ONBOARDING_CHUNK_SIZE = 50
export const MAX_ONBOARDING_BYTES = 5 * 1024 * 1024

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface OnboardingColumn {
  name: string
  label: string
  required: boolean
  type: string
  choices: string[]
  help: string
  example: string
  max_length: number | null
}

export interface OnboardingDataset {
  key: string
  label: string
  description: string
  feeds: string
  sheet_name: string
  order: number
  depends_on: string[]
  soft_depends_on: string[]
  natural_key: string[]
  module_link: string
  columns: OnboardingColumn[]
  existing_count: number
  last_import: { run_id: string; at: string | null; created: number; updated: number } | null
  dependencies_met: boolean
  missing_dependencies: string[]
}

export interface DatasetCounts {
  total: number
  create: number
  update: number
  unchanged: number
  errors: number
  warnings: number
  example_ignored: number
}

export interface OnboardingMessage {
  column: string
  message: string
}

export interface OnboardingRow {
  sheet: string
  row: number
  action: string
  errors: OnboardingMessage[]
  warnings: OnboardingMessage[]
  data: Record<string, string>
  commit?: string
  message?: string
}

export interface CommitCounts {
  created: number
  updated: number
  unchanged: number
  failed: number
  skipped: number
}

export interface OnboardingRun {
  id: string
  filename: string
  file_type: string
  status: 'uploaded' | 'validated' | 'committing' | 'done' | 'failed' | 'cancelled'
  valid_only: boolean
  created_at: string
  completed_at: string | null
  order: string[]
  labels: Record<string, string>
  datasets: Record<string, DatasetCounts>
  totals: { total: number; create: number; update: number; unchanged: number; errors: number; warnings: number; sheet_errors: number }
  sheet_errors: Record<string, string>
  ignored_columns: Record<string, string[]>
  warnings: string[]
  commit: { next_offset: number; total: number; done: boolean; summary: Record<string, CommitCounts> }
  error_message: string
}

export interface UploadResult extends OnboardingRun {
  issues: OnboardingRow[]
  issues_truncated: boolean
}

export interface RunRows extends OnboardingRun {
  rows: { count: number; page: number; page_size: number; results: OnboardingRow[] }
}

export interface CommitChunk extends OnboardingRun {
  done: boolean
  next_offset: number
  total: number
  rows: { sheet: string; row: number; status: string; message: string }[]
  /** Files a dataset produced in this chunk (e.g. generated logins), as CSV text. Only the first chunk has a header row. */
  extras?: Record<string, { filename: string; columns?: string[]; csv: string; count: number }>
}

/** Extras joined across all chunks of one import. */
export type CommitExtras = Record<string, { filename: string; csv: string; count: number }>

export function mergeExtras(into: CommitExtras, chunk?: CommitChunk['extras']): CommitExtras {
  for (const [name, e] of Object.entries(chunk ?? {})) {
    const cur = into[name]
    into[name] = cur
      ? { filename: cur.filename, csv: cur.csv + e.csv, count: cur.count + e.count }
      : { filename: e.filename, csv: e.csv, count: e.count }
  }
  return into
}

export interface CommitAllResult {
  extras: CommitExtras
  last: CommitChunk | null
  cancelled: boolean
  error: unknown
}

export { importErrorMessage as onboardingErrorMessage }

class OnboardingService {
  async listDatasets(): Promise<OnboardingDataset[]> {
    const r = await axios.get(`${BASE}/datasets/`, { headers: authHeaders() })
    return r.data.datasets
  }

  async downloadWorkbook(keys?: string[]): Promise<Blob> {
    const r = await axios.get(`${BASE}/template/`, {
      headers: authHeaders(),
      params: keys && keys.length ? { datasets: keys.join(',') } : undefined,
      responseType: 'blob',
    })
    return r.data
  }

  async downloadDatasetTemplate(key: string, fileFormat: 'xlsx' | 'csv'): Promise<Blob> {
    const r = await axios.get(`${BASE}/datasets/${key}/template/`, {
      headers: authHeaders(),
      params: { file_format: fileFormat },
      responseType: 'blob',
    })
    return r.data
  }

  async upload(file: File, dataset?: string): Promise<UploadResult> {
    const body = new FormData()
    body.append('file', file)
    if (dataset) {
      body.append('dataset', dataset)
    }
    const r = await axios.post(`${BASE}/runs/`, body, { headers: authHeaders() })
    return r.data
  }

  async getRun(id: string, params: { dataset?: string; status?: string; page?: number; page_size?: number } = {}): Promise<RunRows> {
    const r = await axios.get(`${BASE}/runs/${id}/`, { headers: authHeaders(), params })
    return r.data
  }

  async commit(id: string, opts: { limit?: number; validOnly?: boolean; offset?: number } = {}): Promise<CommitChunk> {
    const r = await axios.post(
      `${BASE}/runs/${id}/commit/`,
      { limit: opts.limit ?? ONBOARDING_CHUNK_SIZE, valid_only: opts.validOnly ? 'true' : undefined, offset: opts.offset },
      { headers: authHeaders() }
    )
    return r.data
  }

  /** Chunked commit loop. `onProgress` after each chunk; `shouldStop` is checked between chunks. */
  async commitAll(
    id: string,
    opts: { validOnly?: boolean; limit?: number; onProgress?: (c: CommitChunk) => void; shouldStop?: () => boolean } = {}
  ): Promise<CommitAllResult> {
    let last: CommitChunk | null = null
    const extras: CommitExtras = {}
    for (;;) {
      let res: CommitChunk
      try {
        res = await this.commit(id, { limit: opts.limit, validOnly: opts.validOnly, offset: last?.next_offset })
      } catch (error) {
        return { last, extras, cancelled: true, error }
      }
      last = res
      mergeExtras(extras, res.extras)
      opts.onProgress?.(res)
      if (res.done || res.total === 0) {
        return { last: res, extras, cancelled: false, error: null }
      }
      if (opts.shouldStop?.()) {
        return { last: res, extras, cancelled: true, error: null }
      }
    }
  }

  async downloadErrors(id: string): Promise<Blob> {
    const r = await axios.get(`${BASE}/runs/${id}/errors/`, { headers: authHeaders(), responseType: 'blob' })
    return r.data
  }

  async cancel(id: string): Promise<void> {
    await axios.delete(`${BASE}/runs/${id}/`, { headers: authHeaders() })
  }

  /** Number of students in the school (drives the "set up your school" dashboard card). */
  async studentCount(): Promise<number> {
    const r = await axios.get(`${API_BASE_URL}/academics/students/`, { headers: authHeaders(), params: { page_size: 1 } })
    const d = r.data
    return typeof d?.count === 'number' ? d.count : Array.isArray(d) ? d.length : 0
  }
}

export const onboardingService = new OnboardingService()
