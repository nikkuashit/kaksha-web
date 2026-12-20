/**
 * Keeps a list screen's filters in the page address (`?status=active&section=...`), both ways, without changing how
 * the screen holds them: the screen keeps its own state; this copies it into the URL as it changes (replacing the
 * history entry, so Back does not step through every keystroke) and copies the URL back into the state when it
 * changes from outside (a shared link, the global search, a saved view). The address is what a saved view stores.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'

type Values<K extends string> = Record<K, string>

export function useFilterUrlSync<K extends string>(keys: readonly K[], values: Values<K>, apply: (next: Values<K>) => void) {
  const { searchStr } = useLocation()
  const navigate = useNavigate() as unknown as (options: { to: string; search: (prev: Record<string, unknown>) => Record<string, unknown>; replace: boolean }) => void
  const fromUrl = useMemo(() => {
    const params = new URLSearchParams(searchStr)
    return Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Values<K>
  }, [searchStr, keys])
  const same = (a: Values<K>, b: Values<K>) => keys.every((k) => (a[k] ?? '') === (b[k] ?? ''))
  const pending = useRef(false)

  // address -> screen (first load, and whenever the address changes from outside)
  useEffect(() => {
    if (!same(fromUrl, values)) {
      pending.current = true
      apply(fromUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchStr])

  // screen -> address
  const key = keys.map((k) => values[k] ?? '').join('\u0001')
  useEffect(() => {
    if (pending.current) {
      pending.current = false
      return
    }
    if (!same(values, fromUrl)) {
      navigate({
        to: '.',
        search: (prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, values[k] || undefined])) }),
        replace: true,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/** The non-empty filters of a screen, ready to save as a view. */
export function activeFilters<K extends string>(keys: readonly K[], values: Values<K>): Record<string, string> {
  return Object.fromEntries(keys.filter((k) => (values[k] ?? '') !== '').map((k) => [k, values[k]]))
}
