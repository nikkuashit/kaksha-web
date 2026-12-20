/**
 * Loads a person's pinned menu items once when the admin shell mounts, changes them optimistically and saves the whole
 * ordered list. Plain fetch (no React Query), so layouts that render without a query client keep working.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { prefsApi } from '../services/api/prefsApi'
import { FavoritesContext, MAX_FAVORITES, type FavoritesApi } from './useFavorites'

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    let alive = true
    prefsApi.favorites().then((items) => { if (alive) {setIds(items)} }).catch(() => undefined)   // no pins is a fine fallback
    return () => { alive = false }
  }, [])

  const save = useCallback((next: string[], previous: string[]) => {
    setIds(next)
    prefsApi.saveFavorites(next).then(setIds).catch(() => {
      setIds(previous)
      toast.error('Could not save your pinned pages. Please try again.')
    })
  }, [])

  const value = useMemo<FavoritesApi>(() => ({
    ids,
    isPinned: (id) => ids.includes(id),
    toggle: (id) => {
      if (ids.includes(id)) {
        save(ids.filter((x) => x !== id), ids)
      } else if (ids.length >= MAX_FAVORITES) {
        toast.error(`You can pin up to ${MAX_FAVORITES} pages. Unpin one first.`)
      } else {
        save([...ids, id], ids)
      }
    },
    move: (id, direction) => {
      const at = ids.indexOf(id)
      const to = at + direction
      if (at < 0 || to < 0 || to >= ids.length) {return}
      const next = [...ids]
      ;[next[at], next[to]] = [next[to], next[at]]
      save(next, ids)
    },
  }), [ids, save])

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}
