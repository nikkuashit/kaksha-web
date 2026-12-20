/**
 * Marks a translation key that is built at runtime (e.g. `status.${value}`), which tsc cannot check.
 * Static keys are type-checked against the English JSON; use this only for the pattern-built ones.
 */
export function dynamicKey(key: string): never {
  return key as never
}
