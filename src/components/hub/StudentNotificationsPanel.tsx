import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useStudentEvents } from '../../hooks/useHub'
import { hubErrorStatus } from '../../services/api/hubApi'
import { EventTimeline } from './EventTimeline'
import { LoadError, LoadingBlock } from './hubUi'

/** "Notifications" tab on the student page: what we sent this student's family and what happened. */
export function StudentNotificationsPanel({ studentId }: { studentId: string }) {
  const { t } = useTranslation('hub')
  const { readOnly } = useAuth()
  const { data, isLoading, isError, error, refetch } = useStudentEvents(studentId)
  const forbidden = isError && hubErrorStatus(error) === 403
  return (
    <section className="bg-white rounded-lg border border-border p-4 space-y-3" aria-labelledby="student-notif-heading" data-testid="student-notifications">
      <div>
        <h2 id="student-notif-heading" className="text-lg font-semibold">{t('student.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('student.subtitle')}</p>
      </div>
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && (forbidden
        ? <p role="alert" className="text-sm text-muted-foreground">{t('student.forbidden')}</p>
        : <LoadError message={t('student.loadError')} onRetry={() => void refetch()} />)}
      {data && data.length === 0 && <p className="text-sm text-muted-foreground" data-testid="student-notifications-empty">{t('student.empty')}</p>}
      {data && data.length > 0 && <EventTimeline events={data} studentId={studentId} canAcknowledge={!readOnly} />}
    </section>
  )
}
