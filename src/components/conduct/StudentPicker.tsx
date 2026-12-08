import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { academicsService } from '@/services/api/academicsApi'

/** Search-as-you-type student chooser (needs 2+ characters). */
export function StudentPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t } = useTranslation('nav')
  const [term, setTerm] = useState('')
  const q = term.trim()
  const { data } = useQuery({
    queryKey: ['student-picker', q],
    queryFn: () => academicsService.getStudents({ search: q }),
    enabled: q.length >= 2,
    staleTime: 30_000,
  })
  const rows = data?.results ?? []
  return (
    <div className="space-y-2">
      <Input
        aria-label={t('wellbeing.behaviour.student')}
        placeholder={t('wellbeing.behaviour.studentPlaceholder')}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      {rows.length > 0 && (
        <select
          aria-label={t('wellbeing.behaviour.student')}
          className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          size={Math.min(rows.length + 1, 6)}
        >
          {rows.map((s) => (
            <option key={s.id} value={s.id}>
              {s.first_name} {s.last_name} ({s.admission_number})
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
