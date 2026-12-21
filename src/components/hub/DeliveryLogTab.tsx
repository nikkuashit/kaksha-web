import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useDeliveryLog, useStudentEvents } from '../../hooks/useHub'
import { DELIVERY_STATUSES, HUB_CHANNELS, hubErrorStatus, type DeliveryFilters, type DeliveryLogRow } from '../../services/api/hubApi'
import { HUB_EVENT_TYPES } from '../../lib/hubEvents'
import { maskPhone } from '../../lib/hubMasking'
import { EventTimeline } from './EventTimeline'
import { LoadError, LoadingBlock, StatusChip } from './hubUi'
import { eventName, inputClass, useFormatDateTime } from './hubHelpers'
import { dynamicKey } from '../../lib/dynamicKey'

function TimelineDrawer({ studentId, studentName, onClose }: { studentId: string; studentName: string; onClose: () => void }) {
  const { t } = useTranslation('hub')
  const { t: tc } = useTranslation('common')
  const { readOnly } = useAuth()
  const panel = useRef<HTMLDivElement>(null)
  const { data, isLoading, isError, refetch } = useStudentEvents(studentId)
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') {onClose()} }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={(e) => { if (e.target === e.currentTarget) {onClose()} }}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="timeline-drawer-title"
        tabIndex={-1}
        data-testid="timeline-drawer"
        className="bg-white w-full sm:max-w-xl h-full overflow-y-auto p-5 space-y-4 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="timeline-drawer-title" className="text-lg font-semibold">{t('log.timelineTitle', { name: studentName })}</h2>
            <p className="text-sm text-muted-foreground">{t('log.timelineSubtitle')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={tc('close')} className="p-3 -m-2 rounded-lg hover:bg-muted">
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        {isLoading && <LoadingBlock label={t('loading')} />}
        {isError && <LoadError message={t('student.loadError')} onRetry={() => void refetch()} />}
        {data && data.length === 0 && <p className="text-sm text-muted-foreground">{t('student.empty')}</p>}
        {data && data.length > 0 && <EventTimeline events={data} studentId={studentId} canAcknowledge={!readOnly} />}
      </div>
    </div>
  )
}

export function DeliveryLogTab() {
  const { t } = useTranslation('hub')
  const fmt = useFormatDateTime()
  const [filters, setFilters] = useState<DeliveryFilters>({})
  const [open, setOpen] = useState<{ id: string; name: string } | null>(null)
  const { data, isLoading, isError, error, refetch } = useDeliveryLog(filters)
  const closeDrawer = useCallback(() => setOpen(null), [])
  const set = (k: keyof DeliveryFilters, v: string) => setFilters((f) => ({ ...f, [k]: v || undefined }))
  const unavailable = isError && hubErrorStatus(error) === 404

  const rows: DeliveryLogRow[] = data ?? []
  return (
    <section className="space-y-4" aria-labelledby="hub-log-heading" data-testid="delivery-log">
      <div>
        <h2 id="hub-log-heading" className="text-lg font-semibold">{t('log.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('log.subtitle')}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="log-status" className="block text-sm font-medium mb-1">{t('log.filter.status')}</label>
          <select id="log-status" className={inputClass} value={filters.status ?? ''} onChange={(e) => set('status', e.target.value)}>
            <option value="">{t('log.filter.all')}</option>
            {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="log-channel" className="block text-sm font-medium mb-1">{t('log.filter.channel')}</label>
          <select id="log-channel" className={inputClass} value={filters.channel ?? ''} onChange={(e) => set('channel', e.target.value)}>
            <option value="">{t('log.filter.all')}</option>
            {HUB_CHANNELS.map((c) => <option key={c} value={c}>{t(`channel.${c}`)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="log-event" className="block text-sm font-medium mb-1">{t('log.filter.event')}</label>
          <select id="log-event" className={inputClass} value={filters.event_type ?? ''} onChange={(e) => set('event_type', e.target.value)}>
            <option value="">{t('log.filter.all')}</option>
            {HUB_EVENT_TYPES.map((e) => <option key={e} value={e}>{eventName(t, e)}</option>)}
          </select>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t('log.privacy')}</p>

      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && (unavailable
        ? <p role="alert" className="text-sm text-muted-foreground">{t('log.unavailable')}</p>
        : <LoadError message={t('log.loadError')} onRetry={() => void refetch()} />)}
      {data && rows.length === 0 && (
        <p className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground" data-testid="delivery-log-empty">{t('log.empty')}</p>
      )}
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full text-sm" data-testid="delivery-table">
            <caption className="sr-only">{t('log.title')}</caption>
            <thead className="bg-muted text-left">
              <tr>
                {['when', 'event', 'student', 'channel', 'status', 'contact', 'timeline'].map((c) => (
                  <th key={c} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">{t(dynamicKey(`log.col.${c}`))}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const sid = r.student
                return (
                <tr key={r.id} className="border-t border-border" data-testid="delivery-row">
                  <td className="px-3 py-2 whitespace-nowrap">{fmt(r.sent_at ?? r.created_at ?? r.scheduled_for)}</td>
                  <td className="px-3 py-2">{eventName(t, r.event_type ?? null) || '-'}</td>
                  <td className="px-3 py-2">{r.student_name ?? '-'}</td>
                  <td className="px-3 py-2">{t(`channel.${r.channel}`, { defaultValue: r.channel })}</td>
                  <td className="px-3 py-2"><StatusChip status={r.status} />{r.error_code && <span className="block text-xs text-red-800">{r.error_code}</span>}</td>
                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap" data-testid="delivery-contact">{maskPhone(r.contact_masked) || '-'}</td>
                  <td className="px-3 py-2">
                    {sid ? (
                      <button
                        type="button"
                        className="underline text-primary min-h-[44px] sm:min-h-0"
                        onClick={() => setOpen({ id: sid, name: r.student_name ?? t('log.thisStudent') })}
                        aria-label={t('log.openTimeline', { name: r.student_name ?? t('log.thisStudent') })}
                      >
                        {t('log.timeline')}
                      </button>
                    ) : '-'}
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {open && <TimelineDrawer studentId={open.id} studentName={open.name} onClose={closeDrawer} />}
    </section>
  )
}
