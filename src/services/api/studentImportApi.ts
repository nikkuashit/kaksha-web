/**
 * Student import API (Excel / CSV bulk import of students and parents).
 * Endpoints live under /academics/student-imports/ and are school-admin only.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
const BASE = `${API_BASE_URL}/academics/student-imports`

const BYTES_PER_MB = 1024
const HTTP_FORBIDDEN = 403
const HTTP_TOO_LARGE = 413
export const MAX_IMPORT_BYTES = 5 * BYTES_PER_MB * BYTES_PER_MB
export const MAX_IMPORT_ROWS = 2000

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface ImportMessage {
  field: string
  message: string
}

export type ImportRowStatus = 'ok' | 'warning' | 'error' | 'skip'

export interface ImportPreviewRow {
  row: number
  status: ImportRowStatus
  action: 'create' | 'update' | 'skip' | 'error'
  errors: ImportMessage[]
  warnings: ImportMessage[]
  data: Record<string, string>
  section_label: string
  parent: { match: 'new' | 'existing' | 'none'; name?: string; phone?: string; shared_in_file?: boolean }
}

export interface ImportPreviewSummary {
  total: number
  valid: number
  errors: number
  warnings: number
  skipped: number
  to_create: number
  to_update: number
  new_parents: number
  existing_parents: number
}

export interface ImportPreview {
  rows: ImportPreviewRow[]
  summary: ImportPreviewSummary
  token: string
  job_id: string
  ignored_columns: string[]
}

export interface ImportCommitRow {
  row: number
  admission_number: string
  name: string
  status: 'created' | 'updated' | 'skipped' | 'failed' | 'would_create' | 'would_update'
  message: string
}

export interface ImportCommitResult {
  job_id: string
  status: string
  dry_run: boolean
  offset: number
  next_offset: number
  done: boolean
  total: number
  /** Running totals for the whole job (same object as `summary`). */
  summary_so_far: ImportCommitResult['summary']
  /** Present while more chunks remain: use it for the next call. */
  token: string | null
  summary: ImportPreviewSummary & {
    created: number
    updated: number
    skipped: number
    failed: number
    parents_created: number
    parents_linked: number
    processed: number
  }
  rows: ImportCommitRow[]
  credentials_filename: string | null
  credentials_csv: string | null
}

export interface ImportJob {
  id: string
  filename: string
  status: string
  created_by: string | null
  total_rows: number
  created_count: number
  skipped_count: number
  failed_count: number
  created_at: string
}

export interface ImportOptions {
  updateExisting?: boolean
  dryRun?: boolean
  offset?: number
  limit?: number
}

export const IMPORT_CHUNK_SIZE = 50

/** Message to show for a failed import call (API `error` first, then a status-based fallback). */
export function importErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string; detail?: string } | undefined
    if (data?.error) {
      return data.error
    }
    if (data?.detail) {
      return data.detail
    }
    if (error.response?.status === HTTP_FORBIDDEN) {
      return 'Only school administrators can import students.'
    }
    if (error.response?.status === HTTP_TOO_LARGE) {
      return 'File is larger than 5 MB.'
    }
  }
  return 'Could not reach the server. Check your connection and try again.'
}

function form(fields: Record<string, string | Blob | undefined>): FormData {
  const body = new FormData()
  Object.entries(fields).forEach(([k, v]) => v !== undefined && body.append(k, v))
  return body
}

export interface CommitAllResult {
  last: ImportCommitResult | null
  rows: ImportCommitRow[]
  credentialsCsv: string
  filename: string | null
  cancelled: boolean
  /** Set when a chunk failed part-way: earlier chunks (and their logins) are kept. */
  error: unknown
}

class StudentImportService {
  /** Download the template as a Blob (sent with the bearer token, never in the URL). */
  async downloadTemplate(format: 'xlsx' | 'csv'): Promise<Blob> {
    const response = await axios.get(`${BASE}/template/`, {
      headers: authHeaders(),
      params: { format },
      responseType: 'blob',
    })
    return response.data
  }

  async preview(file: File, opts: ImportOptions = {}): Promise<ImportPreview> {
    const response = await axios.post(
      `${BASE}/preview/`,
      form({ file, update_existing: opts.updateExisting ? 'true' : undefined }),
      { headers: authHeaders() }
    )
    return response.data
  }

  async commit(token: string, opts: ImportOptions = {}): Promise<ImportCommitResult> {
    const response = await axios.post(
      `${BASE}/commit/`,
      form({
        token,
        update_existing: opts.updateExisting === undefined ? undefined : String(opts.updateExisting),
        dry_run: opts.dryRun ? 'true' : undefined,
        offset: opts.offset === undefined ? undefined : String(opts.offset),
        limit: opts.limit === undefined ? undefined : String(opts.limit),
      }),
      { headers: authHeaders() }
    )
    return response.data
  }

  /**
   * Commit in chunks (each call is its own short request). Returns the last response plus the
   * credentials CSV assembled from every chunk. `onProgress` fires after each chunk; `shouldStop`
   * is checked between chunks (Cancel) - rows already written stay written.
   */
  async commitAll(
    token: string,
    opts: ImportOptions & { onProgress?: (r: ImportCommitResult) => void; shouldStop?: () => boolean } = {}
  ): Promise<CommitAllResult> {
    const rows: ImportCommitRow[] = []
    let csv = ''
    let filename: string | null = null
    let offset = 0
    let current = token
    let last: ImportCommitResult | null = null
    for (;;) {
      let res: ImportCommitResult
      try {
        res = await this.commit(current, {
          updateExisting: opts.updateExisting,
          offset,
          limit: opts.limit ?? IMPORT_CHUNK_SIZE,
        })
      } catch (error) {
        return { last, rows, credentialsCsv: csv, filename, cancelled: true, error }
      }
      last = res
      rows.push(...res.rows)
      csv += res.credentials_csv ?? ''
      filename = filename ?? res.credentials_filename
      opts.onProgress?.(res)
      if (res.done) {
        return { last: res, rows, credentialsCsv: csv, filename, cancelled: false, error: null }
      }
      if (opts.shouldStop?.()) {
        return { last: res, rows, credentialsCsv: csv, filename, cancelled: true, error: null }
      }
      offset = res.next_offset
      current = res.token ?? current
    }
  }

  async listJobs(page = 1): Promise<{ count: number; results: ImportJob[] }> {
    const response = await axios.get(`${BASE}/`, { headers: authHeaders(), params: { page } })
    return response.data
  }
}

export const studentImportService = new StudentImportService()

/** Save text/blob data through a temporary object URL. */
export function saveBlob(data: Blob, filename: string): void {
  const url = window.URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export function saveCredentialsCsv(csv: string, filename: string): void {
  saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename)
}
