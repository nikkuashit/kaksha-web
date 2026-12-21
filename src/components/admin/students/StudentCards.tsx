/**
 * StudentCards: the students list on a phone. One card per student with the essentials, Details and Edit up front,
 * and the other actions under "More". The wide table (StudentsTable) is kept for larger screens.
 */
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Edit, Eye, MoreHorizontal, User } from 'lucide-react'
import type { Student } from '../../../services/api/academicsApi'
import { studentStatusClass } from './studentStatus'

interface StudentCardsProps {
  students: Student[]
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
  onResetPassword: (student: Student) => void
  selectedIds?: Set<string>
  onToggleStudent?: (student: Student) => void
}

const ACTION = 'flex min-h-11 w-full items-center px-4 text-left text-sm hover:bg-muted'

export function StudentCards({ students, onEdit, onDelete, onResetPassword, selectedIds, onToggleStudent }: StudentCardsProps) {
  const { t } = useTranslation('common')
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card" data-testid="student-cards">
      {students.map((s) => {
        const name = `${s.first_name} ${s.last_name}`
        const photo = s.current_photo?.image_url ?? s.photo
        const selected = !!selectedIds?.has(s.id)
        return (
          <li key={s.id} className={`flex items-start gap-3 p-3 ${selected ? 'bg-primary/5' : ''}`}>
            {selectedIds && onToggleStudent && (
              <input
                type="checkbox"
                className="mt-3 size-5 shrink-0"
                aria-label={t('studentList.select', { name })}
                checked={selected}
                onChange={() => onToggleStudent(s)}
              />
            )}
            <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
              {photo ? <img src={photo} alt={name} className="size-full object-cover" /> : <User className="size-5 text-muted-foreground" aria-hidden />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[s.admission_number, s.section_name, s.roll_number ? t('studentList.roll', { n: s.roll_number }) : null].filter(Boolean).join(' · ')}
              </p>
              <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${studentStatusClass(s.status)}`}>{s.status}</span>
            </div>
            <div className="flex shrink-0 items-center">
              <Link
                to="/admin/students/$studentId"
                params={{ studentId: s.id }}
                className="flex size-11 items-center justify-center rounded-lg hover:bg-muted"
                aria-label={t('studentList.details', { name })}
              >
                <Eye className="size-5 text-muted-foreground" aria-hidden />
              </Link>
              <button type="button" onClick={() => onEdit(s)} className="flex size-11 items-center justify-center rounded-lg hover:bg-muted" aria-label={t('studentList.edit', { name })}>
                <Edit className="size-5 text-muted-foreground" aria-hidden />
              </button>
              <details className="relative">
                <summary
                  className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-muted [&::-webkit-details-marker]:hidden"
                  aria-label={t('studentList.more', { name })}
                >
                  <MoreHorizontal className="size-5 text-muted-foreground" aria-hidden />
                </summary>
                <div className="absolute right-0 z-10 mt-1 w-56 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-lg">
                  <Link to="/admin/timetable/locate" search={{ student: s.id }} className={ACTION}>{t('studentList.where')}</Link>
                  <Link to="/admin/students/$studentId/health" params={{ studentId: s.id }} className={ACTION}>{t('studentList.health')}</Link>
                  <button type="button" onClick={() => onResetPassword(s)} className={ACTION}>{t('studentList.resetPassword')}</button>
                  <button type="button" onClick={() => onDelete(s)} className={`${ACTION} text-destructive`}>{t('studentList.delete')}</button>
                </div>
              </details>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
