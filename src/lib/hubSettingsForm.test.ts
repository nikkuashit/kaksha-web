import { describe, it, expect } from 'vitest'
import { toForm, toPatch, validateForm } from './hubSettingsForm'
import { SETTINGS } from '../components/hub/hubTestData'

describe('hours form', () => {
  it('reads the API shape (HH:MM:SS to HH:MM, caps as text)', () => {
    const f = toForm(SETTINGS)
    expect(f.open).toBe('08:00')
    expect(f.timezone).toBe('Asia/Kolkata')
    expect(f.caps).toEqual({ whatsapp: '500', sms: '300', voice: '' })
    expect(f.monthlyCap).toBe('1500')
    expect(f.days).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('defaults the time zone to Asia/Kolkata when none is set', () => {
    expect(toForm({ ...SETTINGS, hours: { ...SETTINGS.hours, timezone: '' } }).timezone).toBe('Asia/Kolkata')
  })

  it('accepts the loaded settings', () => {
    expect(validateForm(toForm(SETTINGS))).toEqual({})
  })

  it('validates days, time order, caps, monthly cap and threshold', () => {
    const base = toForm(SETTINGS)
    expect(validateForm({ ...base, days: [] }).days).toBe('noDays')
    expect(validateForm({ ...base, open: '16:00' }).open).toBe('openAfterClose')
    expect(validateForm({ ...base, open: '15:00' }).open).toBe('openAfterClose')
    expect(validateForm({ ...base, open: '' }).open).toBe('timeRequired')
    expect(validateForm({ ...base, windowStart: '22:00' }).window).toBe('windowOrder')
    expect(validateForm({ ...base, timezone: '  ' }).timezone).toBe('timezoneRequired')
    expect(validateForm({ ...base, caps: { ...base.caps, sms: '-3' } }).caps).toBe('capInvalid')
    expect(validateForm({ ...base, caps: { ...base.caps, sms: '2.5' } }).caps).toBe('capInvalid')
    expect(validateForm({ ...base, monthlyCap: '-1' }).monthly).toBe('monthlyInvalid')
    expect(validateForm({ ...base, monthlyCap: 'abc' }).monthly).toBe('monthlyInvalid')
    expect(validateForm({ ...base, monthlyCap: '' })).toEqual({})
    expect(validateForm({ ...base, threshold: '0' }).threshold).toBe('thresholdInvalid')
    expect(validateForm({ ...base, threshold: '101' }).threshold).toBe('thresholdInvalid')
  })

  it('builds the PATCH: empty cap removes the limit, other channels are kept, empty monthly cap is null', () => {
    const current = { ...SETTINGS, daily_cap_per_channel: { whatsapp: 500, sms: 300, push: 9 } }
    const f = { ...toForm(current), caps: { whatsapp: '', sms: '250', voice: '40' }, monthlyCap: '' }
    const patch = toPatch(f, current)
    expect(patch.daily_cap_per_channel).toEqual({ sms: 250, voice: 40, push: 9 })
    expect(patch.monthly_cost_cap).toBeNull()
    expect(patch.hours?.open_time).toBe('08:00')
    expect(patch.hours?.working_weekdays).toEqual([0, 1, 2, 3, 4, 5])
    expect(patch.alert_threshold_percent).toBe(80)
    expect('enabled' in patch).toBe(false)
    expect('assume_consent_for_transactional' in patch).toBe(false)
  })

  it('formats the monthly cap with two decimals', () => {
    expect(toPatch({ ...toForm(SETTINGS), monthlyCap: '1200' }, SETTINGS).monthly_cost_cap).toBe('1200.00')
  })
})
