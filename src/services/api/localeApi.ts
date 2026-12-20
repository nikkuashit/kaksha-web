/**
 * School locale API (kaksha-api, /tenants/locale/).
 *   GET   -> the school's locale plus `options` (countries with their defaults, currencies, languages)
 *   PATCH {country_code?, timezone?, default_language?, currency?, weekend_days?, apply_country_defaults?}
 *         -> the new locale. 400 {<field>: [msg]} on a bad value. School admins only.
 */
import axios from 'axios'
import type { SchoolLocale } from '../../lib/locale'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface CountryOption {
  code: string
  country_code: string
  timezone: string
  default_language: string
  currency: string
  weekend_days: number[]
}

export interface LocaleOptions {
  countries: CountryOption[]
  currencies: string[]
  languages: string[]
}

export interface LocaleSettings extends SchoolLocale {
  options: LocaleOptions
}

export interface LocalePatch {
  country_code?: string
  timezone?: string
  default_language?: string
  currency?: string
  weekend_days?: number[]
}

export const localeApi = {
  async get(): Promise<LocaleSettings> {
    const { data } = await axios.get<LocaleSettings>(`${API_BASE_URL}/tenants/locale/`, { headers: headers() })
    return data
  },
  async save(patch: LocalePatch): Promise<SchoolLocale> {
    const { data } = await axios.patch<SchoolLocale>(`${API_BASE_URL}/tenants/locale/`, patch, { headers: headers() })
    return data
  },
}
