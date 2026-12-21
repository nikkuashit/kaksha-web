/** Badge colours for a student's status (used by the desktop table and the phone cards). */
const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  inactive: 'bg-gray-100 text-gray-700',
  graduated: 'bg-blue-100 text-blue-700',
  transferred: 'bg-amber-100 text-amber-700',
}

export function studentStatusClass(status: string): string {
  return STATUS_STYLES[status] ?? STATUS_STYLES.inactive ?? ''
}
