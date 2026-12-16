/**
 * School identity API: logo, cover picture and the authorised signatories
 * (names + signatures printed on report cards, certificates, receipts, ID cards).
 *
 * Contract (kaksha-api, /tenants/):
 *   GET|PUT|PATCH|DELETE /tenants/identity/            multipart `logo` and/or `cover`; DELETE ?field=logo|cover
 *                                                      JSON PATCH {theme_color: '#1d4ed8'} sets the theme colour, {theme_color: null}
 *                                                      resets it; a 400 {detail | theme_color: [msg]} means the colour is unusable.
 *                                                      Responses carry theme_color plus read-only theme_foreground and theme_contrast.
 *   GET|POST             /tenants/authorities/
 *   GET|PATCH|DELETE     /tenants/authorities/<id>/    (DELETE deactivates)
 *   POST                 /tenants/authorities/<id>/signature/   multipart `file` + `consent`, or JSON {data_url, consent}
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type IdentityField = 'logo' | 'cover'
export type AuthorityUse = 'report_card' | 'certificate' | 'receipt' | 'id_card'
export const AUTHORITY_USES: AuthorityUse[] = ['report_card', 'certificate', 'receipt', 'id_card']

export interface SchoolIdentity {
  logo_url: string | null
  cover_url: string | null
  logo_updated_at: string | null
  cover_updated_at: string | null
  /** The school's theme colour ('#rrggbb'), or null for the Kaksha default. */
  theme_color?: string | null
  /** Read-only: '#ffffff' or '#0f172a', the text colour that reads best on theme_color. */
  theme_foreground?: string | null
  /** Read-only: contrast ratio of theme_foreground on theme_color. */
  theme_contrast?: number | null
}

export interface Authority {
  id: string
  name: string
  designation: string
  is_active: boolean
  is_default: boolean
  uses: AuthorityUse[]
  has_signature: boolean
  /** Short-lived signed URL; do not cache it. */
  signature_url: string | null
  signed_at: string | null
  signed_by_name: string | null
}

export interface AuthorityInput {
  name: string
  designation: string
  uses: AuthorityUse[]
  is_default?: boolean
  is_active?: boolean
}

function unwrapList<T>(data: T[] | { results?: T[] }): T[] {
  return Array.isArray(data) ? data : (data.results ?? [])
}

export const identityApi = {
  async getIdentity(): Promise<SchoolIdentity> {
    return (await axios.get(`${API_BASE_URL}/tenants/identity/`, { headers: headers() })).data
  },
  /** Uploads a logo and/or cover (only the provided files are sent). */
  async saveIdentity(files: { logo?: File | null; cover?: File | null }): Promise<SchoolIdentity> {
    const form = new FormData()
    if (files.logo) {form.append('logo', files.logo)}
    if (files.cover) {form.append('cover', files.cover)}
    return (await axios.patch(`${API_BASE_URL}/tenants/identity/`, form, { headers: headers() })).data
  },
  /** Sets the theme colour ('#rrggbb'), or resets it to the default with null. */
  async saveThemeColor(themeColor: string | null): Promise<SchoolIdentity> {
    return (
      await axios.patch(`${API_BASE_URL}/tenants/identity/`, { theme_color: themeColor }, { headers: headers() })
    ).data
  },
  async removeIdentityImage(field: IdentityField): Promise<void> {
    await axios.delete(`${API_BASE_URL}/tenants/identity/`, { headers: headers(), params: { field } })
  },

  async listAuthorities(): Promise<Authority[]> {
    return unwrapList((await axios.get(`${API_BASE_URL}/tenants/authorities/`, { headers: headers() })).data)
  },
  async createAuthority(input: AuthorityInput): Promise<Authority> {
    return (await axios.post(`${API_BASE_URL}/tenants/authorities/`, input, { headers: headers() })).data
  },
  async updateAuthority(id: string, input: Partial<AuthorityInput>): Promise<Authority> {
    return (await axios.patch(`${API_BASE_URL}/tenants/authorities/${id}/`, input, { headers: headers() })).data
  },
  /** Deactivates (the server keeps the record so old documents still resolve). */
  async deactivateAuthority(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/tenants/authorities/${id}/`, { headers: headers() })
  },
  /** Saves a signature drawn on the pad (PNG data URL). Consent is mandatory. */
  async setSignatureFromDataUrl(id: string, dataUrl: string, consent: boolean): Promise<Authority> {
    return (
      await axios.post(
        `${API_BASE_URL}/tenants/authorities/${id}/signature/`,
        { data_url: dataUrl, consent },
        { headers: headers() },
      )
    ).data
  },
  /** Saves an uploaded signature image. Consent is sent as a form field. */
  async setSignatureFromFile(id: string, file: File, consent: boolean): Promise<Authority> {
    const form = new FormData()
    form.append('file', file)
    form.append('consent', consent ? 'true' : 'false')
    return (await axios.post(`${API_BASE_URL}/tenants/authorities/${id}/signature/`, form, { headers: headers() })).data
  },
}
