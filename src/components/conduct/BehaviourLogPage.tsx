import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useBehaviourSummary } from '@/hooks/useConduct'
import { ENTRY_TYPES, SEVERITIES, type BehaviourFilters } from '@/services/api/conductApi'
import { BehaviourEntryForm } from './BehaviourEntryForm'
import { BehaviourList } from './BehaviourList'

const selectClass = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

/** School-wide list view used by admin, counsellor and (scoped by the API) teachers. */
export function BehaviourLogPage({ privileged }: { privileged: boolean }) {
  const { t } = useTranslation('nav')
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState<{ entry_type: string; severity: string; search: string; pending: boolean }>({
    entry_type: '', severity: '', search: '', pending: false,
  })
  const filters: BehaviourFilters = {
    entry_type: f.entry_type, severity: f.severity, search: f.search.trim(),
    follow_up: f.pending ? 'pending' : undefined,
  }
  const { data: s } = useBehaviourSummary()
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t('wellbeing.behaviour.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('wellbeing.behaviour.subtitle')}</p>
        </div>
        {!adding && (
          <Button type="button" onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4 mr-1" aria-hidden="true" />{t('wellbeing.behaviour.add')}
          </Button>
        )}
      </div>
      {s && (
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {([
            ['summaryTotal', s.total], ['summary30', s.last_30_days],
            ['summaryPending', s.follow_ups_pending], ['summaryOverdue', s.follow_ups_overdue],
          ] as const).map(([k, n]) => (
            <div key={k} className="rounded-lg border border-border bg-white p-3">
              <dt className="text-xs text-muted-foreground">{t(`wellbeing.behaviour.${k}`)}</dt>
              <dd className="text-2xl font-semibold">{n}</dd>
            </div>
          ))}
        </dl>
      )}
      {adding && <BehaviourEntryForm privileged={privileged} onDone={() => setAdding(false)} />}
      <div className="flex flex-wrap gap-2 items-center">
        <Input
          className="max-w-xs" aria-label={t('wellbeing.behaviour.searchPlaceholder')}
          placeholder={t('wellbeing.behaviour.searchPlaceholder')} value={f.search}
          onChange={(e) => setF({ ...f, search: e.target.value })}
        />
        <select className={selectClass} aria-label={t('wellbeing.behaviour.type')} value={f.entry_type}
          onChange={(e) => setF({ ...f, entry_type: e.target.value })}>
          <option value="">{t('wellbeing.behaviour.filterType')}</option>
          {ENTRY_TYPES.map((x) => <option key={x} value={x}>{t(`wellbeing.behaviour.type_${x}`)}</option>)}
        </select>
        <select className={selectClass} aria-label={t('wellbeing.behaviour.severity')} value={f.severity}
          onChange={(e) => setF({ ...f, severity: e.target.value })}>
          <option value="">{t('wellbeing.behaviour.filterSeverity')}</option>
          {SEVERITIES.map((x) => <option key={x} value={x}>{t(`wellbeing.behaviour.severity_${x}`)}</option>)}
        </select>
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={f.pending} onChange={(e) => setF({ ...f, pending: e.target.checked })} />
          {t('wellbeing.behaviour.pendingOnly')}
        </label>
      </div>
      <div className="bg-white rounded-lg border border-border p-4">
        <BehaviourList filters={filters} privileged={privileged} showStudent />
      </div>
    </div>
  )
}
