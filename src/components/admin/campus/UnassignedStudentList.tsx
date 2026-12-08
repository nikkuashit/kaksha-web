/**
 * Searchable, paged checklist of students without a house. Renders PAGE_SIZE rows at a time
 * ("Show more" reveals the next page) so a school with hundreds of students stays usable.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { inputClass, btnGhost } from './campusUtils'
import type { UnassignedStudent } from '../../../services/api/housesApi'

export const UNASSIGNED_PAGE_SIZE = 50

export function filterUnassigned(rows: UnassignedStudent[], query: string): UnassignedStudent[] {
  const q = query.trim().toLowerCase()
  if (!q) {return rows}
  return rows.filter((s) =>
    `${s.full_name} ${s.section_name} ${s.admission_number}`.toLowerCase().includes(q))
}

interface Props {
  rows: UnassignedStudent[]
  selected: Set<string>
  onToggle: (id: string) => void
  onSelectAll: (ids: string[]) => void
}

export function UnassignedStudentList({ rows, selected, onToggle, onSelectAll }: Props) {
  const { t } = useTranslation('campus')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(UNASSIGNED_PAGE_SIZE)
  const matches = filterUnassigned(rows, query)
  const visible = matches.slice(0, limit)
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 items-center">
        <input
          type="search" className={`${inputClass} max-w-xs`} value={query} data-testid="unassigned-search"
          placeholder={t('houses.searchStudents', 'Search students')} aria-label={t('houses.searchStudents', 'Search students')}
          onChange={(e) => { setQuery(e.target.value); setLimit(UNASSIGNED_PAGE_SIZE) }}
        />
        <button type="button" className={btnGhost} onClick={() => onSelectAll(matches.map((r) => r.id))}>
          {t('houses.selectAll')}{query.trim() ? ` (${matches.length})` : ''}
        </button>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-1 text-sm max-h-72 overflow-auto" data-testid="unassigned-list">
        {visible.map((s) => (
          <li key={s.id}>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={selected.has(s.id)} onChange={() => onToggle(s.id)} /> {s.full_name}{' '}
              <span className="text-muted-foreground">{s.section_name}</span>
            </label>
          </li>
        ))}
      </ul>
      {matches.length > visible.length && (
        <button type="button" className={btnGhost} data-testid="unassigned-show-more" onClick={() => setLimit((n) => n + UNASSIGNED_PAGE_SIZE)}>
          {t('houses.showMore', 'Show more')} ({visible.length}/{matches.length})
        </button>
      )}
    </div>
  )
}
