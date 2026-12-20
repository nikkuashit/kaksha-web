/**
 * Per-school comparison table for the group dashboard. Sortable columns,
 * rows that need attention are highlighted (and say why in words).
 */
import { dynamicKey } from '@/lib/dynamicKey'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, ExternalLink } from 'lucide-react'
import { formatINR } from '../../lib/format'
import type { GroupDashboardSchool } from '../../services/api/groupsApi'
import { StatusChip } from './StatusChip'
import {
  LOW_ATTENDANCE_PERCENT,
  LOW_COLLECTION_PERCENT,
  attentionReasons,
  percentLabel,
  sortSchools,
  type SortDir,
  type SortKey,
} from './groupUtils'

interface SchoolsTableProps {
  schools: GroupDashboardSchool[]
  onOpenSchool: (school: GroupDashboardSchool) => void
}

const COLUMNS: { key: SortKey; align: 'left' | 'right' }[] = [
  { key: 'name', align: 'left' },
  { key: 'students', align: 'right' },
  { key: 'attendance_percent_today', align: 'right' },
  { key: 'sections_not_marked', align: 'right' },
  { key: 'fees_billed', align: 'right' },
  { key: 'collection_percent', align: 'left' },
  { key: 'fees_outstanding', align: 'right' },
  { key: 'chronic_absent_students', align: 'right' },
]

export function SchoolsTable({ schools, onOpenSchool }: SchoolsTableProps) {
  const { t } = useTranslation('groups')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const rows = useMemo(() => sortSchools(schools, sortKey, sortDir), [schools, sortKey, sortDir])

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      // Problems first: lowest attendance / collection on top, everything else biggest first.
      setSortDir(key === 'name' || key === 'attendance_percent_today' || key === 'collection_percent' ? 'asc' : 'desc')
    }
  }

  const reasonText = (s: GroupDashboardSchool) =>
    attentionReasons(s).map((r) =>
      t(`attention.${r}`, {
        collection: LOW_COLLECTION_PERCENT,
        attendance: LOW_ATTENDANCE_PERCENT,
        count: s.sections_not_marked,
      }),
    )

  return (
    <div className="bg-white rounded-xl border border-border overflow-x-auto">
      <table className="w-full text-sm min-w-[56rem]">
        <caption className="sr-only">{t('table.caption')}</caption>
        <thead className="bg-muted/30">
          <tr>
            {COLUMNS.map((c) => {
              const active = c.key === sortKey
              const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={`px-3 py-2 font-semibold ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(c.key)}
                    className="inline-flex items-center gap-1 min-h-9 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  >
                    {t(dynamicKey(`table.col.${c.key}`))}
                    <Icon className="w-3.5 h-3.5 text-muted-foreground" aria-hidden />
                  </button>
                </th>
              )
            })}
            <th scope="col" className="px-3 py-2 text-left font-semibold">
              {t('table.col.subscription')}
            </th>
            <th scope="col" className="px-3 py-2">
              <span className="sr-only">{t('table.col.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((s) => {
            const reasons = reasonText(s)
            const attention = reasons.length > 0
            return (
              <tr
                key={s.slug}
                data-testid={`school-row-${s.slug}`}
                data-attention={attention ? 'true' : 'false'}
                className={attention ? 'bg-amber-50' : undefined}
              >
                <th scope="row" className="px-3 py-3 text-left font-medium align-top">
                  <div>{s.name}</div>
                  {attention && (
                    <ul className="mt-1 space-y-0.5 font-normal">
                      {reasons.map((r) => (
                        <li key={r} className="flex items-center gap-1 text-xs text-amber-800">
                          <AlertTriangle className="w-3 h-3 flex-shrink-0" aria-hidden />
                          {r}
                        </li>
                      ))}
                    </ul>
                  )}
                </th>
                <td className="px-3 py-3 text-right align-top">{s.students}</td>
                <td className="px-3 py-3 text-right align-top">{percentLabel(s.attendance_percent_today)}</td>
                <td className="px-3 py-3 text-right align-top">{s.sections_not_marked}</td>
                <td className="px-3 py-3 text-right align-top">{formatINR(s.fees_billed)}</td>
                <td className="px-3 py-3 align-top min-w-[9rem]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span>{formatINR(s.fees_collected)}</span>
                    <span className="text-xs text-muted-foreground">{percentLabel(s.collection_percent)}</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={t('table.collectionBar', { school: s.name })}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(Math.min(100, Math.max(0, s.collection_percent)))}
                    className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden"
                  >
                    <div
                      className={`h-full ${s.collection_percent < LOW_COLLECTION_PERCENT && s.fees_billed > 0 ? 'bg-amber-500' : 'bg-green-600'}`}
                      style={{ width: `${Math.min(100, Math.max(0, s.collection_percent))}%` }}
                    />
                  </div>
                </td>
                <td className="px-3 py-3 text-right align-top">{formatINR(s.fees_outstanding)}</td>
                <td className="px-3 py-3 text-right align-top">{s.chronic_absent_students}</td>
                <td className="px-3 py-3 align-top">
                  <StatusChip status={s.subscription_status} />
                </td>
                <td className="px-3 py-3 text-right align-top">
                  <button
                    type="button"
                    onClick={() => onOpenSchool(s)}
                    aria-label={t('openSchoolNamed', { school: s.name })}
                    className="inline-flex items-center gap-1.5 px-3 min-h-9 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  >
                    {t('openSchool')}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
