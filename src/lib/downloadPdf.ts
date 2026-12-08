/**
 * Authenticated PDF download.
 *
 * Fetches the PDF as a blob with the bearer token in the Authorization header
 * (never in the URL) and triggers a browser save from an object URL.
 */
import { useCallback, useState } from 'react'
import axios from 'axios'
import { toast } from 'sonner'

const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403
const HTTP_NOT_FOUND = 404
const HTTP_SERVER_ERROR = 500
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/** Human-readable reason for a failed download. */
export function downloadErrorMessage(error: unknown): string {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  if (status === HTTP_FORBIDDEN || status === HTTP_NOT_FOUND) {
    return 'This document is not available.'
  }
  if (status === HTTP_UNAUTHORIZED) {
    return 'Your session has expired. Please sign in again.'
  }
  if (status && status >= HTTP_SERVER_ERROR) {
    return 'The server could not create the PDF. Please try again.'
  }
  return 'Could not download the PDF. Check your connection and try again.'
}

function filenameFromHeader(disposition: unknown): string | null {
  if (typeof disposition !== 'string') {
    return null
  }
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  return match ? match[1] : null
}

/** Download `path` (server-relative, e.g. /fees/payments/<id>/receipt_pdf/) and save it. */
export async function downloadPdf(path: string, fallbackFilename = 'document.pdf'): Promise<void> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`
  const response = await axios.get<Blob>(url, { headers: authHeaders(), responseType: 'blob' })
  const blob = new Blob([response.data], { type: 'application/pdf' })
  const filename =
    filenameFromHeader((response.headers as Record<string, unknown> | undefined)?.['content-disposition']) ??
    fallbackFilename
  const objectUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(objectUrl)
}

/**
 * Authenticated download of any file (csv / xlsx ...): same pattern as downloadPdf
 * (bearer token in the header, blob -> object URL), but keeps the server's content type.
 */
export async function downloadFile(
  path: string,
  fallbackFilename: string,
  params?: Record<string, string>,
): Promise<void> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`
  const response = await axios.get<Blob>(url, { headers: authHeaders(), responseType: 'blob', params })
  const headers = response.headers as Record<string, unknown> | undefined
  const type = typeof headers?.['content-type'] === 'string' ? headers['content-type'] : 'application/octet-stream'
  const blob = new Blob([response.data], { type })
  const filename = filenameFromHeader(headers?.['content-disposition']) ?? fallbackFilename
  const objectUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(objectUrl)
}

/** Hook: `run(path, filename)` with a loading flag and an error toast. Returns true on success. */
export function usePdfDownload() {
  const [loadingPath, setLoadingPath] = useState<string | null>(null)
  const run = useCallback(async (path: string, fallbackFilename?: string) => {
    setLoadingPath(path)
    try {
      await downloadPdf(path, fallbackFilename)
      return true
    } catch (error) {
      toast.error(downloadErrorMessage(error))
      return false
    } finally {
      setLoadingPath(null)
    }
  }, [])
  return { run, loadingPath, isLoading: loadingPath !== null }
}
