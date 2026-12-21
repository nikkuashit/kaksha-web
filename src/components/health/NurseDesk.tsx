import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { useMarkParentInformed, useNurseDashboard, useStudentLookup } from '@/hooks/useNurse'
import { healthErrorMessage } from '@/services/api/healthApi'

const card = 'bg-white rounded-lg border border-border p-4 md:p-6 space-y-3'

function StudentFinder() {
  const { t } = useTranslation('nav')
  const [term, setTerm] = useState('')
  const { data = [], isFetching } = useStudentLookup(term)
  return (
    <section className={card} aria-label={t('wellbeing.nurse.findStudent')}>
      <h2 className="text-lg font-semibold">{t('wellbeing.nurse.findStudent')}</h2>
      <Input aria-label={t('wellbeing.nurse.findStudent')} placeholder={t('wellbeing.nurse.findPlaceholder')}
        value={term} onChange={(e) => setTerm(e.target.value)} />
      {term.trim().length >= 2 && !isFetching && data.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('wellbeing.nurse.noMatch')}</p>
      )}
      <ul className="divide-y divide-border text-sm">
        {data.map((s) => (
          <li key={s.id} className="py-2 flex items-center justify-between gap-2">
            <span>{s.name} <span className="text-muted-foreground">({s.admission_number}{s.class ? `, ${s.class}` : ''})</span></span>
            <Link to="/admin/students/$studentId/health" params={{ studentId: s.id }} className="text-primary text-sm">
              {t('wellbeing.nurse.openHealth')}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Nurse landing page: to-do (overdue immunisations, parents to inform) plus student lookup. */
export function NurseDesk() {
  const { t } = useTranslation('nav')
  const { data, isLoading, isError, refetch } = useNurseDashboard()
  const inform = useMarkParentInformed()

  const markInformed = (studentId: string, visitId: string) =>
    inform.mutate({ studentId, visitId }, {
      onSuccess: () => toast.success(t('wellbeing.nurse.informed')),
      onError: (e) => toast.error(healthErrorMessage(e)),
    })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('wellbeing.nurse.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('wellbeing.nurse.subtitle')}</p>
      </div>
      <StudentFinder />
      {isLoading && <SkeletonCard />}
      {isError && <ErrorState title={t('wellbeing.nurse.loadError')} description="" onRetry={() => refetch()} />}
      {data && (
        <>
          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-border bg-white p-3">
              <dt className="text-xs text-muted-foreground">{t('wellbeing.nurse.overdueTitle')}</dt>
              <dd className="text-2xl font-semibold">{data.overdue_count}</dd>
            </div>
            <div className="rounded-lg border border-border bg-white p-3">
              <dt className="text-xs text-muted-foreground">{t('wellbeing.nurse.upcoming')}</dt>
              <dd className="text-2xl font-semibold">{data.upcoming_immunisations_30d}</dd>
            </div>
            <div className="rounded-lg border border-border bg-white p-3">
              <dt className="text-xs text-muted-foreground">{t('wellbeing.nurse.visitsToday')}</dt>
              <dd className="text-2xl font-semibold">{data.visits_today}</dd>
            </div>
          </dl>

          <section className={card} aria-label={t('wellbeing.nurse.overdueTitle')}>
            <h2 className="text-lg font-semibold">{t('wellbeing.nurse.overdueTitle')}</h2>
            {data.overdue_immunisations.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('wellbeing.nurse.overdueNone')}</p>
            ) : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th>{t('wellbeing.nurse.student')}</th><th>{t('wellbeing.nurse.vaccine')}</th>
                    <th>{t('wellbeing.nurse.dose')}</th><th>{t('wellbeing.nurse.due')}</th><th />
                  </tr>
                </thead>
                <tbody>
                  {data.overdue_immunisations.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="py-2">{r.student_name}{r.class ? ` (${r.class})` : ''}</td>
                      <td>{r.vaccine_name}</td><td>{r.dose_number}</td>
                      <td className="text-red-600">{r.due_date} ({t('wellbeing.nurse.daysOverdue', { count: r.days_overdue })})</td>
                      <td className="text-right">
                        <Link to="/admin/students/$studentId/health" params={{ studentId: r.student_id }} className="text-primary">
                          {t('wellbeing.nurse.openHealth')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </section>

          <section className={card} aria-label={t('wellbeing.nurse.notInformedTitle')}>
            <h2 className="text-lg font-semibold">{t('wellbeing.nurse.notInformedTitle')}</h2>
            {data.visits_parent_not_informed.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('wellbeing.nurse.notInformedNone')}</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.visits_parent_not_informed.map((v) => (
                  <li key={v.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      <span className="font-medium">{v.student_name}</span>: {v.complaint}
                      <span className="text-muted-foreground"> ({new Date(v.visited_at).toLocaleString(intlLocale())})</span>
                    </span>
                    <Button type="button" size="sm" variant="outline" disabled={inform.isPending}
                      onClick={() => markInformed(v.student_id, v.id)}>
                      {t('wellbeing.nurse.markInformed')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={card} aria-label={t('wellbeing.nurse.recentVisits')}>
            <h2 className="text-lg font-semibold">{t('wellbeing.nurse.recentVisits')}</h2>
            <ul className="divide-y divide-border text-sm">
              {data.recent_visits.map((v) => (
                <li key={v.id} className="py-2">
                  <span className="font-medium">{v.student_name}</span>: {v.complaint}
                  {v.action_taken && <span className="text-muted-foreground"> / {v.action_taken}</span>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
