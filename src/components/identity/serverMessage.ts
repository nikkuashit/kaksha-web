/** Pulls a readable message out of an API error body ({detail} or {field: [msg]}). */
export function serverMessage(err: unknown): string | null {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  if (!data || typeof data !== 'object') {
    return null
  }
  const body = data as Record<string, unknown>
  if (typeof body.detail === 'string') {
    return body.detail
  }
  for (const value of Object.values(body)) {
    if (typeof value === 'string') {
      return value
    }
    if (Array.isArray(value) && typeof value[0] === 'string') {
      return value[0]
    }
  }
  return null
}
