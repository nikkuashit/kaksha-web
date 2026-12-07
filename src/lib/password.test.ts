import { afterEach, describe, expect, it, vi } from 'vitest'
import { generatePassword, LOWERCASE, UPPERCASE, DIGITS, SPECIALS } from './password'
import { secureRandomId, secureRandomInt } from './secureRandom'

afterEach(() => vi.restoreAllMocks())

const has = (s: string, set: string) => [...s].some((c) => set.includes(c))

describe('generatePassword', () => {
  it('defaults to 12 chars and honours length', () => {
    expect(generatePassword()).toHaveLength(12)
    expect(generatePassword(20)).toHaveLength(20)
    expect(generatePassword(4)).toHaveLength(4)
  })

  it('rejects lengths that cannot satisfy the classes', () => {
    expect(() => generatePassword(3)).toThrow(RangeError)
  })

  it('always has all four classes and no ambiguous characters', () => {
    for (let i = 0; i < 500; i++) {
      const p = generatePassword(8)
      expect(has(p, LOWERCASE)).toBe(true)
      expect(has(p, UPPERCASE)).toBe(true)
      expect(has(p, DIGITS)).toBe(true)
      expect(has(p, SPECIALS)).toBe(true)
      expect(p).not.toMatch(/[0O1lI]/)
    }
  })

  it('is unique over many runs', () => {
    const seen = new Set(Array.from({ length: 2000 }, () => generatePassword()))
    expect(seen.size).toBe(2000)
  })

  it('has no strong positional bias for the guaranteed special char', () => {
    const counts = new Array(12).fill(0)
    const N = 12000
    for (let i = 0; i < N; i++) {
      const p = generatePassword()
      // first special char position (specials also come from the pool, so only a smoke test)
      counts[[...p].findIndex((c) => SPECIALS.includes(c))]++
    }
    // first-special position is geometric-ish; position 0 must dominate but the
    // shuffle must still put specials late sometimes
    expect(counts[0]).toBeGreaterThan(counts[5])
    expect(counts.slice(1).some((c) => c > 0)).toBe(true)
  })

  it('works with a mocked crypto source', () => {
    let n = 0
    vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((arr: Uint32Array) => {
      arr[0] = (n++ * 2654435761) >>> 0
      return arr
    }) as never)
    const p = generatePassword()
    expect(p).toHaveLength(12)
    expect(has(p, SPECIALS)).toBe(true)
  })
})

describe('secureRandomInt', () => {
  it('is roughly uniform (no modulo bias smoke test)', () => {
    const max = 7
    const N = 70000
    const counts = new Array(max).fill(0)
    for (let i = 0; i < N; i++) {
      counts[secureRandomInt(max)]++
    }
    for (const c of counts) {
      expect(c).toBeGreaterThan((N / max) * 0.93)
      expect(c).toBeLessThan((N / max) * 1.07)
    }
  })

  it('rejects values in the biased tail', () => {
    // max=3 -> limit = 2^32 - 1; 0xFFFFFFFF must be rejected, next value used
    const seq = [0xffffffff, 4]
    vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((arr: Uint32Array) => {
      arr[0] = seq.shift()!
      return arr
    }) as never)
    expect(secureRandomInt(3)).toBe(1)
  })

  it('validates max', () => {
    expect(() => secureRandomInt(0)).toThrow(RangeError)
    expect(() => secureRandomInt(1.5)).toThrow(RangeError)
  })
})

describe('secureRandomId', () => {
  it('returns prefixed unique ids', () => {
    const a = secureRandomId('file-')
    expect(a).toMatch(/^file-[0-9a-f]{16}$/)
    expect(secureRandomId('file-')).not.toBe(a)
  })
})
