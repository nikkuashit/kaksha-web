/** Form model for "School hours and rules": conversion from/to the API shape, and validation. */
import type { HubSettings, HubSettingsPatch, MeteredUsageChannel } from '../services/api/hubApi'

export const CAP_CHANNELS: MeteredUsageChannel[] = ['whatsapp', 'sms', 'voice']
export const DEFAULT_TIMEZONE = 'Asia/Kolkata'

export interface HoursForm {
  days: number[]
  open: string
  close: string
  timezone: string
  windowStart: string
  windowEnd: string
  closedDates: string[]
  defaultLanguage: string
  caps: Record<MeteredUsageChannel, string>
  monthlyCap: string
  threshold: string
}

const hhmm = (v: string | undefined) => (v ?? '').slice(0, 5)

export function toForm(s: HubSettings): HoursForm {
  const caps = { whatsapp: '', sms: '', voice: '' } as Record<MeteredUsageChannel, string>
  CAP_CHANNELS.forEach((c) => {
    const v = s.daily_cap_per_channel?.[c]
    caps[c] = typeof v === 'number' ? String(v) : ''
  })
  return {
    days: [...(s.hours?.working_weekdays ?? [])].sort(),
    open: hhmm(s.hours?.open_time),
    close: hhmm(s.hours?.close_time),
    timezone: s.hours?.timezone || DEFAULT_TIMEZONE,
    windowStart: hhmm(s.hours?.message_window_start),
    windowEnd: hhmm(s.hours?.message_window_end),
    closedDates: [...(s.hours?.closed_dates ?? [])].sort(),
    defaultLanguage: s.default_language ?? '',
    caps,
    monthlyCap: s.monthly_cost_cap === null || s.monthly_cost_cap === undefined ? '' : String(Number(s.monthly_cost_cap)),
    threshold: String(s.alert_threshold_percent ?? 80),
  }
}

export type FormErrorCode =
  | 'noDays' | 'openAfterClose' | 'windowOrder' | 'timeRequired' | 'timezoneRequired'
  | 'capInvalid' | 'monthlyInvalid' | 'thresholdInvalid'

export type FormErrors = Partial<Record<'days' | 'open' | 'window' | 'timezone' | 'caps' | 'monthly' | 'threshold', FormErrorCode>>

const WHOLE = /^\d+$/

export function validateForm(f: HoursForm): FormErrors {
  const e: FormErrors = {}
  if (f.days.length === 0) {e.days = 'noDays'}
  if (!f.open || !f.close) {e.open = 'timeRequired'} else if (f.open >= f.close) {e.open = 'openAfterClose'}
  if (!f.windowStart || !f.windowEnd) {e.window = 'timeRequired'} else if (f.windowStart >= f.windowEnd) {e.window = 'windowOrder'}
  if (!f.timezone.trim()) {e.timezone = 'timezoneRequired'}
  if (CAP_CHANNELS.some((c) => f.caps[c].trim() !== '' && !WHOLE.test(f.caps[c].trim()))) {e.caps = 'capInvalid'}
  const m = f.monthlyCap.trim()
  if (m !== '' && !(Number.isFinite(Number(m)) && Number(m) >= 0)) {e.monthly = 'monthlyInvalid'}
  const th = f.threshold.trim()
  if (!WHOLE.test(th) || Number(th) < 1 || Number(th) > 100) {e.threshold = 'thresholdInvalid'}
  return e
}

/** The PATCH body. Daily caps of channels this screen does not edit are kept as they are. */
export function toPatch(f: HoursForm, current: HubSettings): HubSettingsPatch {
  const caps: HubSettings['daily_cap_per_channel'] = { ...current.daily_cap_per_channel }
  CAP_CHANNELS.forEach((c) => {
    const v = f.caps[c].trim()
    if (v === '') {delete caps[c]} else {caps[c] = Number(v)}
  })
  const m = f.monthlyCap.trim()
  return {
    daily_cap_per_channel: caps,
    monthly_cost_cap: m === '' ? null : Number(m).toFixed(2),
    alert_threshold_percent: Number(f.threshold),
    default_language: f.defaultLanguage,
    hours: {
      working_weekdays: [...f.days].sort(),
      open_time: f.open,
      close_time: f.close,
      timezone: f.timezone.trim(),
      closed_dates: f.closedDates,
      message_window_start: f.windowStart,
      message_window_end: f.windowEnd,
    },
  }
}
