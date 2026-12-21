import { useCallback, useSyncExternalStore } from 'react'

/** True while the media query matches (and updates when the window changes). `false` where matchMedia is missing. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (typeof window === 'undefined' || !window.matchMedia) { return () => undefined }
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    [query]
  )
  const snapshot = () => (typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches)
  return useSyncExternalStore(subscribe, snapshot, () => false)
}

/** Phones and small tablets: below Tailwind's `md` breakpoint. */
export const PHONE_QUERY = '(max-width: 767px)'
