import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'
import { useAcknowledgeDelivery } from '../../hooks/useHub'
import { hubErrorMessages, type HubDelivery, type HubEvent } from '../../services/api/hubApi'
import { maskPhone } from '../../lib/hubMasking'
import { SeverityChip, StatusChip } from './hubUi'
import { buttonSecondary, eventName, useFormatDateTime } from './hubHelpers'

function DeliveryRow({ d }: { d: HubDelivery }) {
  const { t } = useTranslation('hub')
  const fmt = useFormatDateTime()
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm border-l-2 border-border pl-3" data-testid="timeline-delivery">
      <span className="font-medium">{t(`channel.${d.channel}`, { defaultValue: d.channel })}</span>
      <StatusChip status={d.status} />
      {d.guardian && <span className="text-muted-foreground">{d.guardian}</span>}
      {d.contact_masked && <span className="font-mono text-xs" data-testid="timeline-contact">{maskPhone(d.contact_masked)}</span>}
      <span className="text-xs text-muted-foreground">{t('log.stepAttempt', { step: d.ladder_step + 1, attempt: d.attempt })}</span>
      {(d.sent_at || d.scheduled_for) && <span className="text-xs text-muted-foreground">{fmt(d.sent_at ?? d.scheduled_for)}</span>}
      {d.error_code && <span className="text-xs text-red-800">{t('log.errorCode', { code: d.error_code })}</span>}
    </li>
  )
}

interface Props {
  events: HubEvent[]
  studentId?: string
  /** Staff may mark an event acknowledged (not for read-only viewers). */
  canAcknowledge: boolean
}

/** events -> deliveries -> acknowledgement. Never shows message text or full phone numbers. */
export function EventTimeline({ events, studentId, canAcknowledge }: Props) {
  const { t } = useTranslation('hub')
  const fmt = useFormatDateTime()
  const ack = useAcknowledgeDelivery(studentId)

  const acknowledge = async (event: HubEvent) => {
    const target = event.deliveries[0]
    if (!target) {return}
    try {
      await ack.mutateAsync(target.id)
      toast.success(t('log.acknowledged'))
    } catch (err) {
      toast.error(hubErrorMessages(err)[0] ?? t('saveFailed'))
    }
  }

  return (
    <ol className="space-y-4" data-testid="event-timeline">
      {[...events]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((e) => (
          <li key={e.id} className="rounded-lg border border-border bg-card p-3 space-y-2" data-testid="timeline-event">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-semibold">{eventName(t, e.event_type)}</h4>
              <SeverityChip severity={e.severity} />
              <span className="text-xs text-muted-foreground">{fmt(e.created_at)}</span>
            </div>
            {e.deliveries.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('log.noDeliveries')}</p>
            ) : (
              <ul className="space-y-2">
                {[...e.deliveries].sort((a, b) => a.ladder_step - b.ladder_step).map((d) => <DeliveryRow key={d.id} d={d} />)}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-3 text-sm" data-testid="timeline-ack">
              {e.acknowledged_at ? (
                <p className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4" aria-hidden />
                  {t('log.ackedVia', { via: t(`log.via.${e.acknowledged_via || 'unknown'}`, { defaultValue: e.acknowledged_via }), when: fmt(e.acknowledged_at) })}
                </p>
              ) : (
                <>
                  <p className="text-muted-foreground">{t('log.notAcked')}</p>
                  {canAcknowledge && e.deliveries.length > 0 && (
                    <button type="button" className={buttonSecondary} disabled={ack.isPending} onClick={() => void acknowledge(e)} data-testid="timeline-ack-button">
                      {t('log.markAcked')}
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
    </ol>
  )
}
