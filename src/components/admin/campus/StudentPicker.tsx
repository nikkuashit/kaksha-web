/** Search-as-you-type picker over the school's students. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { academicsService } from '../../../services/api/academicsApi'
import { asList, inputClass } from './campusUtils'

export interface PickedStudent { id: string; first_name: string; last_name: string; admission_number: string }

export function StudentPicker({ onPick, placeholder }: { onPick: (s: PickedStudent) => void; placeholder?: string }) {
  const { t } = useTranslation('campus')
  const [text, setText] = useState('')
  const enabled = text.trim().length >= 2
  const { data } = useQuery({
    queryKey: ['student-picker', text],
    queryFn: () => academicsService.getStudents({ search: text.trim(), status: 'active' }),
    enabled,
  })
  const results = enabled ? asList<PickedStudent>(data).slice(0, 8) : []
  return (
    <div className="relative">
      <input
        className={inputClass}
        value={text}
        placeholder={placeholder ?? t('scholarships.pickStudent')}
        onChange={(e) => setText(e.target.value)}
      />
      {results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full bg-white border border-border rounded-lg shadow max-h-56 overflow-auto">
          {results.map((s) => (
            <li key={s.id}>
              <button type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-muted"
                onClick={() => { onPick(s); setText('') }}>
                {s.first_name} {s.last_name} <span className="text-muted-foreground">({s.admission_number})</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
