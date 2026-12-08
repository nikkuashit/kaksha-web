import { useQuery } from '@tanstack/react-query'
import { Award, CheckCircle2, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { conductApi, type ParentBehaviourEntry } from '../../services/api/conductApi'
import { formatDate } from '@/lib/format'
import { SectionEmpty, SectionError, SectionLoading } from './SectionStates'
import { isNotFound } from './isNotFound'

const TYPE_STYLE: Record<string, string> = {
  achievement: 'bg-emerald-100 text-emerald-800',
  discipline: 'bg-amber-100 text-amber-900',
  counsellor: 'bg-indigo-100 text-indigo-800',
  parent_contact: 'bg-blue-100 text-blue-800',
  other: 'bg-slate-100 text-slate-800',
}

function Entry({ e }: { e: ParentBehaviourEntry }) {
  const { t } = useTranslation('parent')
  const win = e.entry_type === 'achievement'
  const typeKey = `behaviour.type.${e.entry_type}`
  return (
    <li className={`rounded-lg border p-4 ${win ? 'border-emerald-300 bg-emerald-50' : 'bg-card'}`}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TYPE_STYLE[e.entry_type] ?? TYPE_STYLE.other}`}>
          {win && <Award className="h-3 w-3" aria-hidden="true" />}
          {t(typeKey, { defaultValue: e.entry_type_display })}
        </span>
        {e.severity && !win && (
          <span className="rounded-full border px-2 py-0.5 text-xs">
            {t('behaviour.severity.label', { level: t(`behaviour.severity.${e.severity}`) })}
          </span>
        )}
        <time dateTime={e.occurred_on} className="ml-auto text-muted-foreground">{formatDate(e.occurred_on)}</time>
      </div>
      <h3 className="mt-2 font-semibold">{win ? `${t('behaviour.achievementCheer')} ${e.title}` : e.title}</h3>
      {e.description && <p className="mt-1 whitespace-pre-line text-sm">{e.description}</p>}
      {e.follow_up && (
        <div className="mt-3 rounded-md bg-muted/50 p-3 text-sm">
          <p className="font-medium">
            {t('behaviour.followUp')}
            {e.follow_up_date && <span className="font-normal text-muted-foreground"> ({t('behaviour.followUpBy', { date: formatDate(e.follow_up_date) })})</span>}
          </p>
          <p>{e.follow_up}</p>
          <p className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${e.follow_up_done ? 'text-emerald-700' : 'text-amber-800'}`}>
            {e.follow_up_done ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Clock className="h-3 w-3" aria-hidden="true" />}
            {e.follow_up_done ? t('behaviour.done') : t('behaviour.pending')}
          </p>
        </div>
      )}
    </li>
  )
}

/** Entries the school shared with this child's guardians. Renders whitelisted fields only. */
export function ChildBehaviour({ childId }: { childId: string }) {
  const { t } = useTranslation('parent')
  const q = useQuery({
    queryKey: ['parent-behaviour', childId],
    queryFn: () => conductApi.myChild(childId),
    retry: (n, err) => !isNotFound(err) && n < 2,
  })
  if (q.isLoading) {return <SectionLoading label={t('behaviour.title')} />}
  if (q.isError) {return <SectionError ns="behaviour" error={q.error} onRetry={() => void q.refetch()} />}
  const rows = [...(q.data ?? [])].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
  return (
    <section aria-label={t('behaviour.list')} className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('behaviour.intro')}</p>
      {rows.length === 0 ? (
        <SectionEmpty title={t('behaviour.empty')} body={t('behaviour.emptyBody')} />
      ) : (
        <ul className="space-y-3">{rows.map((e) => <Entry key={e.id} e={e} />)}</ul>
      )}
    </section>
  )
}
