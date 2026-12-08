import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { healthApi, vaccinationStatus, type ParentVaccination, type VaccinationStatus } from '../../services/api/healthApi'
import { formatDate } from '@/lib/format'
import { SectionEmpty, SectionError, SectionLoading } from './SectionStates'
import { isNotFound } from './isNotFound'

const CHIP: Record<VaccinationStatus, string> = {
  overdue: 'bg-red-100 text-red-800',
  due_soon: 'bg-amber-100 text-amber-900',
  done: 'bg-emerald-100 text-emerald-800',
  upcoming: 'bg-slate-100 text-slate-800',
}

const todayIso = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function Row({ v, today }: { v: ParentVaccination; today: string }) {
  const { t } = useTranslation('parent')
  const status = vaccinationStatus(v, today)
  const nextDue = v.date_given ? v.next_due_date : v.due_date
  return (
    <li className="rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{v.vaccine_name} <span className="font-normal text-muted-foreground">({t('vaccinations.dose', { n: v.dose_number })})</span></h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP[status]}`}>{t(`vaccinations.status.${status}`)}</span>
      </div>
      <dl className="mt-2 space-y-1 text-sm">
        <dd>{v.date_given ? t('vaccinations.given', { date: formatDate(v.date_given) }) : t('vaccinations.notGiven')}</dd>
        {nextDue && <dd className="text-muted-foreground">{v.date_given ? t('vaccinations.nextDue', { date: formatDate(nextDue) }) : t('vaccinations.due', { date: formatDate(nextDue) })}</dd>}
      </dl>
    </li>
  )
}

/** A parent's read-only view of their child's immunisations. Renders whitelisted fields only (no notes). */
export function ChildVaccinations({ childId }: { childId: string }) {
  const { t } = useTranslation('parent')
  const q = useQuery({
    queryKey: ['parent-vaccinations', childId],
    queryFn: () => healthApi.myChildVaccinations(childId),
    retry: (n, err) => !isNotFound(err) && n < 2,
  })
  const today = todayIso()
  return (
    <section aria-label={t('vaccinations.list')} className="space-y-3">
      <p className="flex items-start gap-2 rounded-md bg-blue-50 p-3 text-sm text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t('vaccinations.privacy')}
      </p>
      {q.isLoading ? <SectionLoading label={t('vaccinations.title')} />
        : q.isError ? <SectionError ns="vaccinations" error={q.error} onRetry={() => void q.refetch()} />
        : (q.data ?? []).length === 0 ? <SectionEmpty title={t('vaccinations.empty')} body={t('vaccinations.emptyBody')} />
        : <ul className="space-y-3">{(q.data ?? []).map((v) => <Row key={v.id} v={v} today={today} />)}</ul>}
    </section>
  )
}
