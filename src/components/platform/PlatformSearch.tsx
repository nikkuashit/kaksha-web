/** Header search of the company console: type two letters, pick a school. Results come from /platform/search/. */
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { platformApi } from '../../services/api/platformApi'

const MIN_LENGTH = 2
const WAIT_MS = 250

export function PlatformSearch() {
  const { t } = useTranslation('platform')
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), WAIT_MS)
    return () => window.clearTimeout(timer)
  }, [text])
  const enabled = q.length >= MIN_LENGTH
  const { data } = useQuery({ queryKey: ['platform', 'search', q], queryFn: () => platformApi.search(q), enabled, retry: false })
  const hits = enabled ? (data?.results ?? []) : []

  return (
    <div className="relative w-full max-w-md" role="search">
      <label htmlFor="platform-search" className="sr-only">{t('search.label')}</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input id="platform-search" type="search" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)}
        placeholder={t('search.placeholder')}
        className="w-full rounded-lg border border-border bg-white py-2 pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60" />
      {enabled && data && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-border bg-white py-1 shadow-lg" aria-label={t('search.results')}>
          {hits.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">{t('search.none')}</li>}
          {hits.map((h) => (
            <li key={`${h.type}-${h.id}`}>
              <a href={h.href} className="block px-3 py-2 text-sm hover:bg-muted">
                <span className="font-medium text-foreground">{h.title}</span>
                {h.subtitle && <span className="block text-xs text-muted-foreground">{h.subtitle}</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
