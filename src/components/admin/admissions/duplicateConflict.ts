/** API contract for 409 possible_duplicate (PRD FR152). */
const HTTP_CONFLICT = 409

export interface DuplicateCandidate {
  id: string
  name: string
  admission_number: string
  date_of_birth: string
  class_label: string
  status: string
  active: boolean
  confidence: 'exact' | 'high' | 'possible'
  reasons: string[]
}

export interface DuplicateConflict {
  code: 'possible_duplicate'
  candidates: DuplicateCandidate[]
}

/** The conflict body of an axios error, or null when the error is something else. */
export function duplicateConflictFrom(error: unknown): DuplicateConflict | null {
  const res = (error as { response?: { status?: number; data?: DuplicateConflict } })?.response
  if (res?.status === HTTP_CONFLICT && res.data?.code === 'possible_duplicate' && Array.isArray(res.data.candidates)) {
    return res.data
  }
  return null
}
