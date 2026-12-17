import { describe, it, expect } from 'vitest'
import { joinWait, lockedReason, sameLadder, setStepChannel, splitWait, validateLadder, type LadderContext } from './hubLadder'
import { CATALOG_ABSENT, CATALOG_DUE, LADDER_2, LADDER_5 } from '../components/hub/hubTestData'

const sev5: LadderContext = { severity: 5, catalog: CATALOG_ABSENT, enabled: true, callsAllowed: true }
const sev2: LadderContext = { severity: 2, catalog: CATALOG_DUE, enabled: true, callsAllowed: true }
const codes = (ctx: LadderContext, l = LADDER_5) => validateLadder(ctx, l).map((i) => i.code)

describe('wait conversion', () => {
  it('shows the largest exact unit', () => {
    expect(splitWait(600)).toEqual({ amount: 10, unit: 'minutes' })
    expect(splitWait(7200)).toEqual({ amount: 2, unit: 'hours' })
    expect(splitWait(86400)).toEqual({ amount: 1, unit: 'days' })
    expect(splitWait(5400)).toEqual({ amount: 90, unit: 'minutes' })
    expect(splitWait(0)).toEqual({ amount: 0, unit: 'minutes' })
  })
  it('round trips', () => {
    expect(joinWait(10, 'minutes')).toBe(600)
    expect(joinWait(2, 'hours')).toBe(7200)
    expect(joinWait(1, 'days')).toBe(86400)
  })
})

describe('guardrail validation (mirrors the API)', () => {
  it('accepts the default ladders', () => {
    expect(codes(sev5)).toEqual([])
    expect(codes(sev2, LADDER_2)).toEqual([])
  })

  it('a critical event cannot be disabled or have calls disallowed', () => {
    expect(codes({ ...sev5, enabled: false })).toContain('sev5Disabled')
    expect(codes({ ...sev5, callsAllowed: false })).toContain('sev5Calls')
    expect(codes({ ...sev2, enabled: false }, LADDER_2)).toEqual([])
  })

  it('a critical event cannot lose whatsapp, sms, voice or the staff task', () => {
    for (const channel of ['whatsapp', 'sms']) {
      const l = setStepChannel(LADDER_5, 0, channel, false)
      expect(codes(sev5, l).some((c) => c === 'sev5First' || c === 'sev5Missing')).toBe(true)
    }
    const noVoice = LADDER_5.map((s) => ({ ...s, channels: s.channels.filter((c) => c !== 'voice') })).filter((s) => s.channels.length)
    expect(codes(sev5, noVoice)).toContain('sev5Missing')
    const noTask = LADDER_5.slice(0, 2)
    expect(codes(sev5, noTask)).toContain('sev5Missing')
  })

  it('a critical event must ask for confirmation in step 1', () => {
    const l = LADDER_5.map((s, i) => (i === 0 ? { ...s, require_ack: false } : s))
    expect(codes(sev5, l)).toContain('sev5Ack')
  })

  it('checks step shape: empty step, unknown channel, task mixed with channels, first step task, waits', () => {
    expect(codes(sev2, [])).toEqual(['noSteps'])
    expect(codes(sev2, [{ channels: [], wait_seconds: 0, require_ack: false }])).toEqual(['stepNeedsChannel'])
    expect(codes(sev2, [{ channels: ['voice'], wait_seconds: 0, require_ack: false }])).toEqual(['channelUnavailable'])
    expect(codes(sev2, [{ channels: ['sms', 'call_task'], wait_seconds: 0, require_ack: false }])).toContain('taskAlone')
    expect(codes(sev2, [{ channels: ['call_task'], wait_seconds: 0, require_ack: false }])).toContain('firstStepTask')
    expect(codes(sev2, [{ channels: ['sms'], wait_seconds: 8 * 86400, require_ack: false }])).toEqual(['waitRange'])
    expect(codes(sev2, [{ channels: ['sms'], wait_seconds: -1, require_ack: false }])).toEqual(['waitRange'])
    expect(codes(sev2, Array.from({ length: 7 }, () => ({ channels: ['sms'], wait_seconds: 0, require_ack: false })))).toContain('tooManySteps')
  })
})

describe('locked channels', () => {
  it('locks the whatsapp and sms switches of step 1 of a critical event', () => {
    expect(lockedReason(sev5, LADDER_5, 0, 'whatsapp')).not.toBeNull()
    expect(lockedReason(sev5, LADDER_5, 0, 'sms')).not.toBeNull()
  })
  it('lets push and in-app be turned off for a critical event', () => {
    expect(lockedReason(sev5, LADDER_5, 0, 'push')).toBeNull()
    expect(lockedReason(sev5, LADDER_5, 0, 'in_app')).toBeNull()
  })
  it('locks voice only while it is the last voice step', () => {
    expect(lockedReason(sev5, LADDER_5, 1, 'voice')).not.toBeNull() // step 1 also has voice, but step 2 is only voice: removing it empties the step
    expect(lockedReason(sev5, LADDER_5, 0, 'voice')).toBeNull() // step 2 still calls
  })
  it('never lets a step end up with no channel', () => {
    expect(lockedReason(sev2, LADDER_2, 1, 'sms')?.code).toBe('stepNeedsChannel')
  })
  it('does not lock non-critical channels that are free to change', () => {
    expect(lockedReason(sev2, LADDER_2, 0, 'whatsapp')).toBeNull()
    expect(lockedReason(sev2, LADDER_2, 0, 'push')).toBeNull()
  })
})

describe('ladder helpers', () => {
  it('setStepChannel adds and removes without touching other steps', () => {
    const added = setStepChannel(LADDER_2, 1, 'push', true)
    expect(added[1].channels).toEqual(['sms', 'push'])
    expect(added[0]).toBe(LADDER_2[0])
    expect(setStepChannel(added, 1, 'push', false)[1].channels).toEqual(['sms'])
  })
  it('sameLadder ignores channel order', () => {
    expect(sameLadder(LADDER_2, [{ ...LADDER_2[0], channels: ['whatsapp', 'push', 'in_app'] }, LADDER_2[1]])).toBe(true)
    expect(sameLadder(LADDER_2, [{ ...LADDER_2[0], wait_seconds: 300 }, LADDER_2[1]])).toBe(false)
  })
})
