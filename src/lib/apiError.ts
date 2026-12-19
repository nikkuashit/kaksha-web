/**
 * A readable message from a failed API call, including calls that asked for a file (responseType 'blob'):
 * there the error body arrives as a Blob and has to be read as text first. Falls back to `fallback`.
 */
export async function apiErrorMessage(err: unknown, fallback: string): Promise<string> {
  let data = (err as { response?: { data?: unknown } })?.response?.data
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    try {
      const text = await data.text()
      data = JSON.parse(text) as unknown
    } catch {
      return fallback
    }
  }
  if (data && typeof data === 'object') {
    const body = data as Record<string, unknown>
    for (const key of ['detail', 'error']) {
      if (typeof body[key] === 'string' && body[key]) {return body[key]}
    }
    for (const value of Object.values(body)) {
      if (typeof value === 'string' && value) {return value}
      if (Array.isArray(value) && typeof value[0] === 'string') {return value[0]}
    }
  }
  return fallback
}
