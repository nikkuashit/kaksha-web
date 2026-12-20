/**
 * Pinned menu items for the admin shell: the shared state and the hook that reads it (the provider that loads and saves
 * it is FavoritesProvider). Without a provider (tests, other shells) the hook is inert: nothing pinned, pinning does nothing.
 */
import { createContext, useContext } from 'react'

export const MAX_FAVORITES = 12

export interface FavoritesApi {
  ids: string[]
  isPinned: (id: string) => boolean
  toggle: (id: string) => void
  move: (id: string, direction: -1 | 1) => void
}

const INERT: FavoritesApi = { ids: [], isPinned: () => false, toggle: () => undefined, move: () => undefined }
export const FavoritesContext = createContext<FavoritesApi>(INERT)

export function useFavorites(): FavoritesApi {
  return useContext(FavoritesContext)
}
