/**
 * Phone masking for the notification hub screens. Only the last four digits are ever shown
 * until a staff member presses "Reveal" on a call task (the full number is then a tel: link).
 */

/** "+91 98765 43210" -> "******3210". Already masked values and short/empty input pass through safely. */
export function maskPhone(value: string | null | undefined): string {
  const raw = (value ?? '').trim()
  if (!raw) {return ''}
  const digits = raw.replace(/\D/g, '')
  if (raw.includes('*') && digits.length <= 4) {return raw}
  if (digits.length === 0) {return '******'}
  return `******${digits.slice(-4)}`
}

/** A tel: href that only contains dialable characters. */
export function telHref(value: string): string {
  const cleaned = value.replace(/[^\d+]/g, '')
  return `tel:${cleaned}`
}
