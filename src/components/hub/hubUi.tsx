/** Small shared pieces for the notification hub screens. */
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { dynamicKey } from '../../lib/dynamicKey'

interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  /** Accessible name (visible text next to the switch is usually better: pass labelledBy instead). */
  label?: string
  labelledBy?: string
  describedBy?: string
  disabled?: boolean
  testId?: string
}

/** A real on/off switch (role="switch"), 44px tap target. */
export function Switch({ checked, onChange, label, labelledBy, describedBy, disabled, testId }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span className={`block h-7 w-12 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-gray-300'}`} aria-hidden />
      <span
        className={`absolute top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[calc(50%+6px)]' : 'left-[calc(50%-18px)]'}`}
        aria-hidden
      />
    </button>
  )
}

const SEVERITY_STYLE: Record<number, string> = {
  1: 'bg-slate-100 text-slate-800 border-slate-300',
  2: 'bg-sky-50 text-sky-900 border-sky-300',
  3: 'bg-amber-50 text-amber-900 border-amber-300',
  4: 'bg-orange-50 text-orange-900 border-orange-400',
  5: 'bg-red-50 text-red-900 border-red-400',
}

/** "Critical" etc. The word carries the meaning; colour only supports it. */
export function SeverityChip({ severity }: { severity: number }) {
  const { t } = useTranslation('hub')
  const sev = Math.min(5, Math.max(1, Math.round(severity)))
  return (
    <span
      data-testid="severity-chip"
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_STYLE[sev]}`}
    >
      {t('severity.chip', { n: sev, name: t(dynamicKey(`severity.name.${sev}`)) })}
    </span>
  )
}

const STATUS_STYLE: Record<string, string> = {
  queued: 'bg-slate-100 text-slate-800 border-slate-300',
  held: 'bg-amber-50 text-amber-900 border-amber-300',
  sent: 'bg-sky-50 text-sky-900 border-sky-300',
  delivered: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  read: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  acknowledged: 'bg-emerald-100 text-emerald-900 border-emerald-400',
  failed: 'bg-red-50 text-red-900 border-red-300',
  skipped: 'bg-gray-100 text-gray-700 border-gray-300',
}

export function StatusChip({ status }: { status: string }) {
  const { t } = useTranslation('hub')
  return (
    <span
      data-testid="status-chip"
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status] ?? STATUS_STYLE.queued}`}
    >
      {t(`status.${status}`, { defaultValue: status })}
    </span>
  )
}

interface MeterProps {
  label: string
  /** Text such as "12 of 500". */
  detail: string
  used: number
  limit: number | null
  testId: string
  /** Warn (amber) at or above this percent. */
  warnAt?: number
}

/** A usage bar like the one on Settings > Your plan: labelled progressbar, amber when close to the limit. */
export function UsageMeter({ label, detail, used, limit, testId, warnAt = 80 }: MeterProps) {
  const pct = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const warn = limit !== null && limit > 0 && (used / limit) * 100 >= warnAt
  return (
    <li className="space-y-1" data-testid={testId}>
      <div className="flex justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-right">{detail}</span>
      </div>
      {limit !== null && limit > 0 && (
        <div
          role="progressbar"
          aria-label={`${label}: ${detail}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className={`h-full ${warn ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </li>
  )
}

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex justify-center py-8">
      <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden />
    </div>
  )
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}{' '}
      <button type="button" className="underline min-h-[44px] sm:min-h-0" onClick={onRetry}>
        {t('retry')}
      </button>
    </p>
  )
}

export function ErrorList({ messages, testId = 'error-list' }: { messages: string[]; testId?: string }) {
  if (messages.length === 0) {return null}
  return (
    <ul role="alert" data-testid={testId} className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 space-y-1 list-disc list-inside">
      {messages.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  )
}

export function Card({ title, subtitle, children, testId, headingId, actions }: {
  title: string
  subtitle?: string
  children: ReactNode
  testId?: string
  headingId: string
  actions?: ReactNode
}) {
  return (
    <section className="bg-white rounded-lg border border-border p-4 sm:p-6 space-y-4" aria-labelledby={headingId} data-testid={testId}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="text-lg font-semibold text-foreground">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
