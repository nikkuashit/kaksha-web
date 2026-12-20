import type { TFunction } from 'i18next'
import type { LadderStep, TaskRole } from '../services/api/hubApi'
import { isTaskStep, splitWait, type GuardrailIssue } from './hubLadder'

export function waitText(t: TFunction<'hub'>, seconds: number): string {
  const { amount, unit } = splitWait(seconds)
  return t(`wait.${unit}`, { count: amount })
}

export function guardrailText(t: TFunction<'hub'>, issue: GuardrailIssue): string {
  return t(`policy.guardrail.${issue.code}`, {
    step: issue.step,
    channel: issue.channel ? t(`channel.${issue.channel}`, { defaultValue: issue.channel }) : '',
    channels: (issue.channels ?? '').split(', ').filter(Boolean).map((c) => t(`channel.${c}`, { defaultValue: c })).join(', '),
  })
}

/** One step as a sentence in plain words ("After 10 minutes, if the parent has not confirmed: send WhatsApp + SMS"). */
export function stepSentence(t: TFunction<'hub'>, ladder: LadderStep[], i: number, defaultRole: TaskRole): string {
  const step = ladder[i]
  const names = step.channels.map((c) => t(`channel.${c}`, { defaultValue: c }))
  const what = isTaskStep(step)
    ? t('policy.step.whatTask', { role: t(`role.${step.assign_role ?? defaultRole}`) })
    : t('policy.step.whatSend', { channels: names.join(' + ') })
  const repeat = (step.repeat ?? 1) > 1 ? ` ${t('policy.step.repeat', { count: step.repeat })}` : ''
  if (i === 0) {return `${t('policy.step.now', { what })}${repeat}`}
  const prev = ladder[i - 1]
  if (prev.wait_seconds <= 0) {return `${t('policy.step.next', { what })}${repeat}`}
  const key = prev.require_ack ? 'policy.step.afterAck' : 'policy.step.afterDelivered'
  return `${t(key, { wait: waitText(t, prev.wait_seconds), what })}${repeat}`
}
