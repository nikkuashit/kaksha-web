/**
 * Cryptographically secure random helpers (crypto.getRandomValues).
 * Use these for passwords, tokens and ids; Math.random() is not acceptable there.
 */

/** Uniform integer in [0, max) using rejection sampling (no modulo bias). */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new RangeError('max must be an integer between 1 and 2^32')
  }
  const limit = 0x100000000 - (0x100000000 % max)
  const buf = new Uint32Array(1)
  for (;;) {
    globalThis.crypto.getRandomValues(buf)
    if (buf[0] < limit) {
      return buf[0] % max
    }
  }
}

/** Unpredictable id string, e.g. for client-side keys. */
export function secureRandomId(prefix = ''): string {
  const bytes = new Uint8Array(8)
  globalThis.crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${prefix}${hex}`
}
