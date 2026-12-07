export type PeriodMarkState = 'none' | 'partial' | 'complete'

/** Works with the API's count (`marked` is a number) and with older boolean payloads. */
export function periodMarkState(i: { marked: number | boolean; is_marked?: boolean; total_students: number }): PeriodMarkState {
  if (i.is_marked === true) { return 'complete' }
  const count = typeof i.marked === 'number' ? i.marked : i.marked ? i.total_students : 0
  if (count <= 0) { return 'none' }
  return count >= i.total_students ? 'complete' : 'partial'
}

export function periodMarkedCount(i: { marked: number | boolean; present_count: number; total_students: number }): number {
  return typeof i.marked === 'number' ? i.marked : i.marked ? i.total_students : 0
}
