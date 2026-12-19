/**
 * Look-in: a company team member viewing ONE school, read-only, for a short time (see the API's platform_ops/lookin.py).
 * The browser only remembers WHICH school and until when; the server enforces everything (read-only, expiry, school).
 */
const KEY = 'platform_lookin'

export interface LookIn {
  slug: string
  name: string
  reason: string
  /** ISO time the server will stop accepting it. */
  expires: string
}

function parse(): LookIn | null {
  try {
    const raw = localStorage.getItem(KEY)
    const value = raw ? (JSON.parse(raw) as Partial<LookIn>) : null
    return value && value.slug && value.expires ? (value as LookIn) : null
  } catch {
    return null
  }
}

/** The open look-in of the signed-in company team member, or null (also after it ran out). */
export function getLookIn(now = Date.now()): LookIn | null {
  if (localStorage.getItem('userRole') !== 'platform_staff') {return null}
  const session = parse()
  if (!session) {return null}
  if (new Date(session.expires).getTime() <= now) {
    localStorage.removeItem(KEY)
    return null
  }
  return session
}

export const lookInActive = (): boolean => getLookIn() !== null

export function setLookIn(session: LookIn) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearLookIn() {
  localStorage.removeItem(KEY)
}
