/**
 * Pure helpers for the "When we contact parents" screen: wait-time conversion and the guardrail
 * checks that mirror kaksha-api notifications/hub/policy.py (validate_policy). The server stays the
 * authority; these checks keep the editor from offering saves that would only be refused.
 */
import { CALL_TASK, type CatalogEntry, type LadderStep } from '../services/api/hubApi'

export const MAX_STEPS = 6
export const MAX_WAIT_SECONDS = 7 * 86400
export const SEV5_REQUIRED = ['whatsapp', 'sms', 'voice', CALL_TASK] as const

export type WaitUnit = 'minutes' | 'hours' | 'days'
const UNIT_SECONDS: Record<WaitUnit, number> = { minutes: 60, hours: 3600, days: 86400 }

/** 600 -> {amount: 10, unit: 'minutes'}; 86400 -> {1, 'days'}. */
export function splitWait(seconds: number): { amount: number; unit: WaitUnit } {
  const s = Math.max(0, Math.round(seconds))
  if (s >= 86400 && s % 86400 === 0) {return { amount: s / 86400, unit: 'days' }}
  if (s >= 3600 && s % 3600 === 0) {return { amount: s / 3600, unit: 'hours' }}
  return { amount: Math.ceil(s / 60), unit: 'minutes' }
}

export function joinWait(amount: number, unit: WaitUnit): number {
  return Math.round(amount * UNIT_SECONDS[unit])
}

export type GuardrailCode =
  | 'noSteps'
  | 'tooManySteps'
  | 'stepNeedsChannel'
  | 'channelUnavailable'
  | 'duplicateChannel'
  | 'taskAlone'
  | 'firstStepTask'
  | 'waitRange'
  | 'sev5Disabled'
  | 'sev5Calls'
  | 'sev5Missing'
  | 'sev5First'
  | 'sev5Ack'
  | 'sev5Task'

export interface GuardrailIssue {
  code: GuardrailCode
  step?: number
  channel?: string
  channels?: string
}

export interface LadderContext {
  severity: number
  catalog: Pick<CatalogEntry, 'channels'>
  enabled: boolean
  callsAllowed: boolean
}

export function validateLadder(ctx: LadderContext, ladder: LadderStep[]): GuardrailIssue[] {
  const issues: GuardrailIssue[] = []
  if (ladder.length === 0) {
    return [{ code: 'noSteps' }]
  }
  if (ladder.length > MAX_STEPS) {
    issues.push({ code: 'tooManySteps' })
  }
  const allowed = new Set<string>([...ctx.catalog.channels, CALL_TASK])
  ladder.forEach((step, i) => {
    const n = i + 1
    if (step.channels.length === 0) {
      issues.push({ code: 'stepNeedsChannel', step: n })
      return
    }
    step.channels.forEach((c) => {
      if (!allowed.has(c)) {issues.push({ code: 'channelUnavailable', step: n, channel: c })}
    })
    if (new Set(step.channels).size !== step.channels.length) {issues.push({ code: 'duplicateChannel', step: n })}
    if (step.channels.includes(CALL_TASK) && step.channels.length > 1) {issues.push({ code: 'taskAlone', step: n })}
    if (!Number.isFinite(step.wait_seconds) || step.wait_seconds < 0 || step.wait_seconds > MAX_WAIT_SECONDS) {
      issues.push({ code: 'waitRange', step: n })
    }
  })
  if (issues.length === 0 && ladder[0].channels.length === 1 && ladder[0].channels[0] === CALL_TASK) {
    issues.push({ code: 'firstStepTask' })
  }
  if (ctx.severity >= 5) {
    if (!ctx.enabled) {issues.push({ code: 'sev5Disabled' })}
    if (!ctx.callsAllowed) {issues.push({ code: 'sev5Calls' })}
    if (issues.length === 0) {
      const union = new Set(ladder.flatMap((s) => s.channels))
      const missing = SEV5_REQUIRED.filter((c) => !union.has(c))
      if (missing.length) {issues.push({ code: 'sev5Missing', channels: missing.join(', ') })}
      const first = new Set(ladder[0].channels)
      if (!(first.has('whatsapp') && first.has('sms'))) {issues.push({ code: 'sev5First' })}
      if (!ladder[0].require_ack) {issues.push({ code: 'sev5Ack' })}
      const taskOk = ladder.some(
        (s) => s.channels.includes(CALL_TASK) && (!s.assign_role || s.assign_role === 'class_teacher' || s.assign_role === 'principal'),
      )
      if (!taskOk) {issues.push({ code: 'sev5Task' })}
    }
  }
  return issues
}

/**
 * Why a channel switch cannot be turned off right now (null = free to change).
 * Turning a channel off is refused when it would break a guardrail or leave a step empty.
 */
export function lockedReason(ctx: LadderContext, ladder: LadderStep[], stepIndex: number, channel: string): GuardrailIssue | null {
  const step = ladder[stepIndex]
  if (!step || !step.channels.includes(channel)) {return null}
  const before = validateLadder(ctx, ladder).map((i) => `${i.code}:${i.step ?? ''}`)
  const simulated = ladder.map((s, i) => (i === stepIndex ? { ...s, channels: s.channels.filter((c) => c !== channel) } : s))
  const after = validateLadder(ctx, simulated)
  return after.find((i) => !before.includes(`${i.code}:${i.step ?? ''}`)) ?? null
}

/** Switch a channel on or off in one step (call task steps are never edited here). */
export function setStepChannel(ladder: LadderStep[], stepIndex: number, channel: string, on: boolean): LadderStep[] {
  return ladder.map((s, i) => {
    if (i !== stepIndex) {return s}
    const has = s.channels.includes(channel)
    if (on && !has) {return { ...s, channels: [...s.channels, channel] }}
    if (!on && has) {return { ...s, channels: s.channels.filter((c) => c !== channel) }}
    return s
  })
}

export function sameLadder(a: LadderStep[], b: LadderStep[]): boolean {
  return JSON.stringify(normalise(a)) === JSON.stringify(normalise(b))
}

function normalise(l: LadderStep[]) {
  return l.map((s) => ({
    c: [...s.channels].sort(),
    w: s.wait_seconds,
    a: !!s.require_ack,
    r: s.repeat ?? 1,
    t: s.assign_role ?? null,
  }))
}

export function isTaskStep(step: LadderStep): boolean {
  return step.channels.length === 1 && step.channels[0] === CALL_TASK
}
