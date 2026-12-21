import { useId, useState } from 'react'
import { dynamicKey } from '@/lib/dynamicKey'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Lock, RotateCcw } from 'lucide-react'
import { useConfirm } from '../ui/confirm-dialog'
import { useResetPolicy, useSavePolicy } from '../../hooks/useHub'
import { hubErrorMessages, type CatalogEntry, type LadderStep, type PolicyPatch, type PolicyRow } from '../../services/api/hubApi'
import {
  isTaskStep, joinWait, lockedReason, sameLadder, setStepChannel, splitWait, validateLadder, type LadderContext, type WaitUnit,
} from '../../lib/hubLadder'
import { guardrailText, stepSentence } from '../../lib/hubPolicyText'
import { ErrorList, SeverityChip, Switch } from './hubUi'
import { buttonPrimary, buttonSecondary, inputClass } from './hubHelpers'

function WaitInput({ id, seconds, disabled, onChange }: { id: string; seconds: number; disabled: boolean; onChange: (s: number) => void }) {
  const { t } = useTranslation('hub')
  const { amount, unit } = splitWait(seconds)
  return (
    <div className="flex gap-2">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        value={amount}
        disabled={disabled}
        onChange={(e) => {
          const n = Math.max(0, Math.floor(Number(e.target.value) || 0))
          onChange(joinWait(n, unit))
        }}
        className={`${inputClass} w-24`}
      />
      <select
        aria-label={t('policy.waitUnit')}
        value={unit}
        disabled={disabled}
        onChange={(e) => onChange(joinWait(amount, e.target.value as WaitUnit))}
        className={`${inputClass} w-32`}
      >
        {(['minutes', 'hours', 'days'] as WaitUnit[]).map((u) => (
          <option key={u} value={u}>{t(`wait.unit.${u}`)}</option>
        ))}
      </select>
    </div>
  )
}

/** The real text from the API; the hand-written sample strings are only a fallback for older servers. */
function Preview({ eventType, previews }: { eventType: string; previews?: CatalogEntry['previews'] }) {
  const { t, i18n } = useTranslation('hub')
  const key = `preview.${eventType}`
  const text = (lng: 'en' | 'hi'): string | null => previews?.[lng] ?? (i18n.exists(`hub:${key}`) ? t(dynamicKey(key), { lng }) : null)
  const en = text('en')
  const hi = text('hi')
  if (!en && !hi) {return null}
  return (
    <details className="rounded-lg border border-border bg-card p-3" data-testid="policy-preview">
      <summary className="cursor-pointer text-sm font-medium min-h-[44px] sm:min-h-0 flex items-center">{t('policy.preview.summary')}</summary>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1">{t('policy.preview.english')}</p>
          <p lang="en" className="rounded-lg bg-muted p-3 text-sm" data-testid="preview-en">{en}</p>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1">{t('policy.preview.hindi')}</p>
          <p lang="hi" className="rounded-lg bg-muted p-3 text-sm" data-testid="preview-hi">{hi}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t('policy.preview.note')}</p>
    </details>
  )
}

interface Props {
  row: PolicyRow
  meta: CatalogEntry
  canEdit: boolean
}

export function PolicyCard({ row, meta, canEdit }: Props) {
  const { t } = useTranslation('hub')
  const uid = useId()
  const save = useSavePolicy()
  const reset = useResetPolicy()
  const { confirm, dialog } = useConfirm()
  const [ladder, setLadder] = useState<LadderStep[]>(row.ladder)
  const [enabled, setEnabled] = useState(row.enabled)
  const [calls, setCalls] = useState(row.calls_allowed)
  const [serverErrors, setServerErrors] = useState<string[]>([])

  const critical = row.severity >= 5
  const ctx: LadderContext = { severity: row.severity, catalog: meta, enabled, callsAllowed: calls }
  const issues = validateLadder(ctx, ladder)
  const dirty = !sameLadder(ladder, row.ladder) || enabled !== row.enabled || calls !== row.calls_allowed
  const busy = save.isPending || reset.isPending
  const editable = canEdit && !busy
  const hasVoice = meta.channels.includes('voice')

  const doSave = async () => {
    setServerErrors([])
    const body: PolicyPatch = {}
    if (!sameLadder(ladder, row.ladder)) {body.ladder = ladder}
    if (enabled !== row.enabled) {body.enabled = enabled}
    if (calls !== row.calls_allowed) {body.calls_allowed = calls}
    try {
      await save.mutateAsync({ eventType: row.event_type, body })
      toast.success(t('policy.saved', { name: row.label }))
    } catch (err) {
      const msgs = hubErrorMessages(err)
      setServerErrors(msgs.length ? msgs : [t('saveFailed')])
    }
  }

  const doReset = async () => {
    const ok = await confirm({
      title: t('policy.resetConfirm.title', { name: row.label }),
      description: t('policy.resetConfirm.body'),
      confirmLabel: t('policy.reset'),
      cancelLabel: t('cancel'),
      destructive: true,
    })
    if (!ok) {return}
    setServerErrors([])
    try {
      await reset.mutateAsync(row.event_type)
      toast.success(t('policy.resetDone', { name: row.label }))
    } catch (err) {
      const msgs = hubErrorMessages(err)
      setServerErrors(msgs.length ? msgs : [t('saveFailed')])
    }
  }

  const discard = () => {
    setLadder(row.ladder)
    setEnabled(row.enabled)
    setCalls(row.calls_allowed)
    setServerErrors([])
  }

  const patchStep = (i: number, patch: Partial<LadderStep>) =>
    setLadder((l) => l.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))

  return (
    <article
      className={`bg-white rounded-lg border p-4 sm:p-5 space-y-4 ${enabled ? 'border-border' : 'border-dashed border-gray-300 bg-gray-50'}`}
      aria-labelledby={`${uid}-title`}
      data-testid={`policy-${row.event_type}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={`${uid}-title`} className="text-base font-semibold">{row.label}</h3>
            <SeverityChip severity={row.severity} />
            {row.customised && (
              <span className="text-xs rounded-full bg-primary/10 text-primary px-2 py-0.5" data-testid="policy-customised">{t('policy.customised')}</span>
            )}
          </div>
          {meta.description && <p className="text-sm text-muted-foreground">{meta.description}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span id={`${uid}-enabled`} className="text-sm font-medium">{t('policy.enabled')}</span>
          <Switch
            checked={enabled}
            onChange={setEnabled}
            labelledBy={`${uid}-enabled`}
            describedBy={critical ? `${uid}-locked` : undefined}
            disabled={!editable || critical}
            testId={`policy-enabled-${row.event_type}`}
          />
        </div>
      </div>
      {critical && (
        <p id={`${uid}-locked`} className="flex items-center gap-2 text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-2">
          <Lock className="w-4 h-4 shrink-0" aria-hidden /> {t('policy.criticalNote')}
        </p>
      )}
      {!enabled && <p className="text-sm text-amber-900" role="note">{t('policy.disabledNote')}</p>}

      <ol className="space-y-3" aria-label={t('policy.stepsLabel', { name: row.label })}>
        {ladder.map((step, i) => {
          const task = isTaskStep(step)
          const last = i === ladder.length - 1
          const sid = `${uid}-s${i}`
          return (
            <li key={i} className="rounded-lg border border-border bg-card p-3 space-y-3" data-testid={`step-${row.event_type}-${i + 1}`}>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('policy.step.label', { n: i + 1 })}</p>
                <p className="text-sm" data-testid="step-sentence">{stepSentence(t, ladder, i, meta.task_role)}</p>
                {step.channels.includes('voice') && <p className="text-xs text-muted-foreground">{t('policy.step.voiceHours')}</p>}
              </div>
              {!task && (
                <fieldset className="space-y-1" disabled={!editable}>
                  <legend className="text-sm font-medium">{t('policy.step.channels')}</legend>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {meta.channels.map((c) => {
                      const checked = step.channels.includes(c)
                      const lock = checked ? lockedReason(ctx, ladder, i, c) : null
                      const cid = `${sid}-${c}`
                      return (
                        <div key={c} className="flex items-center gap-2 min-h-[44px] sm:min-h-[32px]">
                          <input
                            id={cid}
                            type="checkbox"
                            checked={checked}
                            disabled={!!lock || !editable}
                            aria-describedby={lock ? `${cid}-why` : undefined}
                            onChange={(e) => setLadder((l) => setStepChannel(l, i, c, e.target.checked))}
                            className="h-5 w-5"
                          />
                          <label htmlFor={cid} className="text-sm">{t(`channel.${c}`, { defaultValue: c })}</label>
                          {lock && <span id={`${cid}-why`} className="sr-only">{guardrailText(t, lock)}</span>}
                          {lock && <Lock className="w-3.5 h-3.5 text-muted-foreground" aria-hidden />}
                        </div>
                      )
                    })}
                  </div>
                </fieldset>
              )}
              <div className="flex flex-wrap gap-4 items-end">
                {!task && (
                  <div className="flex items-center gap-2 min-h-[44px] sm:min-h-[32px]">
                    <input
                      id={`${sid}-ack`}
                      type="checkbox"
                      checked={step.require_ack}
                      disabled={!editable || (critical && i === 0)}
                      onChange={(e) => patchStep(i, { require_ack: e.target.checked })}
                      className="h-5 w-5"
                    />
                    <label htmlFor={`${sid}-ack`} className="text-sm">{t('policy.step.requireAck')}</label>
                  </div>
                )}
                {!last && (
                  <div>
                    <label htmlFor={`${sid}-wait`} className="block text-sm font-medium mb-1">{t('policy.step.wait')}</label>
                    <WaitInput id={`${sid}-wait`} seconds={step.wait_seconds} disabled={!editable} onChange={(s) => patchStep(i, { wait_seconds: s })} />
                  </div>
                )}
              </div>
              {task && <p className="text-xs text-muted-foreground">{t('policy.step.taskNote')}</p>}
            </li>
          )
        })}
      </ol>

      {hasVoice && (
        <div className="flex items-center gap-2 min-h-[44px] sm:min-h-[32px]">
          <input
            id={`${uid}-calls`}
            type="checkbox"
            checked={calls}
            disabled={!editable || critical}
            onChange={(e) => setCalls(e.target.checked)}
            className="h-5 w-5"
          />
          <label htmlFor={`${uid}-calls`} className="text-sm">{t('policy.callsAllowed')}</label>
        </div>
      )}

      <Preview eventType={row.event_type} previews={meta.previews} />

      {issues.length > 0 && <ErrorList testId="policy-guardrails" messages={issues.map((i) => guardrailText(t, i))} />}
      {serverErrors.length > 0 && <ErrorList testId="policy-server-errors" messages={serverErrors} />}

      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonPrimary} disabled={!dirty || issues.length > 0 || busy} onClick={() => void doSave()} data-testid={`policy-save-${row.event_type}`}>
            {save.isPending ? t('saving') : t('save')}
          </button>
          {dirty && (
            <button type="button" className={buttonSecondary} disabled={busy} onClick={discard}>{t('policy.discard')}</button>
          )}
          {row.customised && (
            <button type="button" className={buttonSecondary} disabled={busy} onClick={() => void doReset()} data-testid={`policy-reset-${row.event_type}`}>
              <RotateCcw className="w-4 h-4" aria-hidden /> {t('policy.reset')}
            </button>
          )}
        </div>
      )}
      {dialog}
    </article>
  )
}
