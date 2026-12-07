/**
 * GlobalSearch: header search box (Ctrl/Cmd+K or "/" to focus).
 * People come from GET /search/ (debounced), pages from the local registry.
 * ARIA combobox + listbox pattern with aria-activedescendant and a live region.
 */
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, Search } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useGlobalSearch } from '../../hooks/useGlobalSearch'
import { MIN_SEARCH_LENGTH, type SearchResult } from '../../services/api/searchApi'
import { resultHref, searchPages, searchRoleFor } from '../../lib/searchPages'
import { loadRecent, saveRecent } from './recentSearches'

type Group = 'Students' | 'Parents' | 'Staff' | 'Pages' | 'Recent searches'

interface Option {
  key: string
  group: Group
  title: string
  subtitle?: string
  badge?: string
  href: string | null
  inactive?: boolean
  /** recent-search options re-run the term instead of navigating */
  term?: string
}

const GROUP_ORDER: Group[] = ['Students', 'Parents', 'Staff', 'Pages']
const GROUP_OF: Record<SearchResult['type'], Group> = { student: 'Students', parent: 'Parents', staff: 'Staff' }
const PEOPLE_BY_ROLE: Record<string, string[]> = {
  admin: ['students', 'parents', 'staff'],
  staff: ['students', 'parents', 'staff'],
  parent: ['students'],
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) {return <>{text}</>}
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'ig'))
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="bg-yellow-100 text-foreground rounded-sm">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}

export function GlobalSearch({ className = '' }: { className?: string }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const role = searchRoleFor(user?.role)
  const people = role ? PEOPLE_BY_ROLE[role] : undefined
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const uid = useId()
  const listId = `${uid}-list`

  const term = query.trim()
  const { results, isLoading, isError, isSettled } = useGlobalSearch(query, { types: people, enabled: !!people })

  const options: Option[] = useMemo(() => {
    if (term.length < MIN_SEARCH_LENGTH) {
      return recent.map((r) => ({ key: `recent-${r}`, group: 'Recent searches' as Group, title: r, href: null, term: r }))
    }
    const out: Option[] = results.map((r) => ({
      key: `${r.type}-${r.id}`,
      group: GROUP_OF[r.type],
      title: r.title,
      subtitle: r.subtitle,
      badge: r.badge,
      href: resultHref(r, role),
      inactive: !r.active,
    }))
    searchPages(term, role).forEach((p) =>
      out.push({ key: p.id, group: 'Pages', title: p.title, subtitle: p.href, href: p.href }),
    )
    const rank = (g: Group) => GROUP_ORDER.indexOf(g)
    return out.sort((a, b) => rank(a.group) - rank(b.group))
  }, [term, results, recent, role])

  useEffect(() => setActive(0), [options.length, term])

  const focusBox = useCallback(() => {
    setRecent(loadRecent())
    setOpen(true)
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        focusBox()
        return
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const el = e.target as HTMLElement | null
        const typing = el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
        if (!typing) {
          e.preventDefault()
          focusBox()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [focusBox])

  useEffect(() => {
    if (!open) {return undefined}
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {setOpen(false)}
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const close = () => {
    setOpen(false)
    setActive(0)
  }

  const choose = (opt: Option) => {
    if (opt.term) {
      setQuery(opt.term)
      inputRef.current?.focus()
      return
    }
    if (!opt.href) {return}
    setRecent(saveRecent(term))
    close()
    setQuery('')
    const [path, qs] = opt.href.split('?')
    const search = qs ? Object.fromEntries(new URLSearchParams(qs)) : undefined
    void navigate({ to: path, search } as Parameters<typeof navigate>[0])
  }

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (options.length ? (i + 1) % options.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (options.length ? (i - 1 + options.length) % options.length : 0))
    } else if (e.key === 'Enter') {
      const opt = options[active]
      if (open && opt) {
        e.preventDefault()
        choose(opt)
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault()
        close()
      } else {
        inputRef.current?.blur()
      }
    }
  }

  if (!role || role === 'driver') {return null}

  const showPanel = open && (options.length > 0 || term.length >= MIN_SEARCH_LENGTH)
  const noResults =
    term.length >= MIN_SEARCH_LENGTH && options.length === 0 && !isLoading && !isError && (isSettled || !people)
  const status = (() => {
    if (term.length < MIN_SEARCH_LENGTH) {return ''}
    if (isError) {return 'Search failed'}
    if (isLoading) {return 'Searching'}
    return noResults ? 'No results' : `${options.length} result${options.length === 1 ? '' : 's'}`
  })()
  const activeId = showPanel && options[active] ? `${uid}-opt-${active}` : undefined

  let lastGroup: Group | null = null
  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search…  (Ctrl K)"
          value={query}
          onFocus={() => {
            setRecent(loadRecent())
            setOpen(true)
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onKeyDown={onInputKey}
          className="w-full min-h-[40px] pl-9 pr-9 text-sm rounded-lg border border-border bg-muted/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        {isLoading && term.length >= MIN_SEARCH_LENGTH && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" aria-hidden />
        )}
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>

      {showPanel && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 mt-1 max-h-96 overflow-y-auto bg-white border border-border rounded-lg shadow-lg z-30 py-1 min-w-[18rem]"
        >
          {options.map((opt, i) => {
            const header = opt.group !== lastGroup
            lastGroup = opt.group
            return (
              <Fragment key={opt.key}>
                {header && (
                  <li role="presentation" className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {opt.group}
                  </li>
                )}
                <li
                  id={`${uid}-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  aria-disabled={!opt.href && !opt.term ? true : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(opt)}
                  onMouseEnter={() => setActive(i)}
                  className={`px-3 py-2 cursor-pointer flex items-center justify-between gap-2 ${
                    i === active ? 'bg-muted' : ''
                  } ${opt.inactive ? 'opacity-60' : ''}`}
                >
                  <span className="min-w-0">
                    <span className="block text-sm text-foreground truncate">
                      <Highlight text={opt.title} query={opt.term ? '' : term} />
                    </span>
                    {opt.subtitle && (
                      <span className="block text-xs text-muted-foreground truncate">
                        <Highlight text={opt.subtitle} query={term} />
                      </span>
                    )}
                  </span>
                  {(opt.badge || opt.inactive) && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {opt.inactive ? 'Inactive' : opt.badge}
                    </span>
                  )}
                </li>
              </Fragment>
            )
          })}
          {term.length >= MIN_SEARCH_LENGTH && isError && (
            <li role="presentation" className="px-3 py-3 text-sm text-destructive">
              Search is unavailable right now. Pages may still be listed above.
            </li>
          )}
          {term.length >= MIN_SEARCH_LENGTH && isLoading && (
            <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">
              Searching…
            </li>
          )}
          {noResults && (
            <li role="presentation" className="px-3 py-3 text-sm text-muted-foreground">
              No results for “{term}”
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
