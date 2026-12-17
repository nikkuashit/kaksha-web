/** Call task helpers: the filters staff use, and how the screen's outcomes map to the API's. */
import type { CallContact, CallOutcome, CallTask } from '../services/api/hubApi'

export type TaskFilter = 'open' | 'mine' | 'done'

/** What the staff member picks. The API only knows reached / unreachable / other. */
export type UiOutcome = 'reached' | 'no_answer' | 'wrong_number' | 'promised_to_pay' | 'other'
export const UI_OUTCOMES: UiOutcome[] = ['reached', 'no_answer', 'wrong_number', 'promised_to_pay', 'other']

const MAP: Record<UiOutcome, { outcome: CallOutcome; prefix: string }> = {
  reached: { outcome: 'reached', prefix: '' },
  no_answer: { outcome: 'unreachable', prefix: 'No answer' },
  wrong_number: { outcome: 'unreachable', prefix: 'Wrong number' },
  promised_to_pay: { outcome: 'other', prefix: 'Promised to pay' },
  other: { outcome: 'other', prefix: '' },
}

/** "No answer: rang three times". The detail is kept in the notes because the API has no such outcome. */
export function toApiCompletion(ui: UiOutcome, notes: string): { outcome: CallOutcome; notes: string } {
  const { outcome, prefix } = MAP[ui]
  const clean = notes.trim()
  return { outcome, notes: prefix ? `${prefix}: ${clean}` : clean }
}

const isOpen = (t: CallTask) => t.status === 'open' || t.status === 'in_progress'

export function filterTasks(tasks: CallTask[], filter: TaskFilter, userId: number | null): CallTask[] {
  if (filter === 'done') {return tasks.filter((t) => !isOpen(t))}
  if (filter === 'mine') {return tasks.filter((t) => isOpen(t) && userId !== null && t.assigned_to === userId)}
  return tasks.filter(isOpen)
}

/** The people to call, in call order. Falls back to the single guardian fields. */
export function contactsOf(task: CallTask): CallContact[] {
  const list = (task.contacts ?? []).filter((c) => c && (c.phone ?? '').trim())
  if (list.length > 0) {return list}
  if (task.guardian_phone) {return [{ name: task.guardian_name, phone: task.guardian_phone }]}
  return []
}

export function isOverdue(task: CallTask, now = Date.now()): boolean {
  return isOpen(task) && !!task.due_at && new Date(task.due_at).getTime() < now
}
