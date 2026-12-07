import { secureRandomInt } from './secureRandom'

// No ambiguous characters (0/O, 1/l/I). The API only enforces Django's
// validators (min length 8, not common, not all numeric, not similar to the
// user), so any special character is accepted; these are shell/URL friendly.
export const LOWERCASE = 'abcdefghjkmnpqrstuvwxyz'
export const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
export const DIGITS = '23456789'
export const SPECIALS = '@#$%!*?'
const ALL = LOWERCASE + UPPERCASE + DIGITS + SPECIALS

const pick = (set: string) => set.charAt(secureRandomInt(set.length))

/** Random password with at least one lowercase, uppercase, digit and special. */
export function generatePassword(length = 12): string {
  if (!Number.isInteger(length) || length < 4) {
    throw new RangeError('Password length must be an integer >= 4')
  }
  const chars = [pick(LOWERCASE), pick(UPPERCASE), pick(DIGITS), pick(SPECIALS)]
  while (chars.length < length) {
    chars.push(pick(ALL))
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
