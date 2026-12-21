/** Shown when the API answers 409 possible_duplicate on admission (PRD FR152). */
import { AlertTriangle } from 'lucide-react'
import type { DuplicateCandidate } from './duplicateConflict'

const CONFIDENCE_LABEL: Record<DuplicateCandidate['confidence'], string> = {
  exact: 'Same admission number',
  high: 'Very likely the same student',
  possible: 'Possibly the same student',
}

interface Props {
  candidates: DuplicateCandidate[]
  isSubmitting?: boolean
  /** Route for the existing record's screen. */
  recordHref?: (candidate: DuplicateCandidate) => string
  onDifferentStudent: () => void
  onCancel: () => void
}

const defaultHref = (c: DuplicateCandidate) => `/admin/students?search=${encodeURIComponent(c.admission_number)}`

export function DuplicateStudentDialog({
  candidates,
  isSubmitting = false,
  recordHref = defaultHref,
  onDifferentStudent,
  onCancel,
}: Props) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dup-title"
        aria-describedby="dup-desc"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0" aria-hidden />
          <div>
            <h2 id="dup-title" className="text-lg font-semibold text-foreground">
              This student may already exist
            </h2>
            <p id="dup-desc" className="text-sm text-muted-foreground mt-1">
              A student with matching details is already in this school. Check before admitting again.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-3">
          {candidates.map((c) => (
            <li key={c.id} className="rounded-lg border border-border p-3 bg-card">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-foreground">{c.name}</p>
                <span className="text-xs rounded bg-amber-100 text-amber-800 px-2 py-0.5">
                  {CONFIDENCE_LABEL[c.confidence]}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Adm. {c.admission_number} · Born {c.date_of_birth}
                {c.class_label ? ` · ${c.class_label}` : ''}
                {!c.active ? ` · ${c.status}` : ''}
              </p>
              {c.reasons.length > 0 && <p className="text-xs text-muted-foreground mt-1">{c.reasons.join('; ')}</p>}
              <a
                href={recordHref(c)}
                className="inline-block mt-2 text-sm font-medium text-primary hover:underline"
              >
                Open existing record
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 min-h-[44px] text-sm rounded-lg border border-border hover:bg-muted"
          >
            Go back and edit
          </button>
          <button
            type="button"
            onClick={onDifferentStudent}
            disabled={isSubmitting}
            className="px-4 py-2 min-h-[44px] text-sm font-medium text-white rounded-lg bg-green-600 hover:bg-green-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Admitting...' : 'This is a different student'}
          </button>
        </div>
      </div>
    </div>
  )
}
