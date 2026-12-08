/**
 * School switcher for group_admin users: the group's schools plus
 * "Group overview". Picking a school sets the tenant and reloads, after
 * emptying the query cache so nothing from the previous school survives.
 */
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Building2, Check, ChevronDown, LayoutDashboard } from 'lucide-react'
import { useMyGroups } from '../../hooks/useGroups'
import { clearSelectedOrgSlug, getActingSchoolSlug, selectOrgSlug } from '../../lib/orgSlug'

export function GroupSchoolSwitcher() {
  const { t } = useTranslation('groups')
  const queryClient = useQueryClient()
  const { data: groups = [] } = useMyGroups()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const currentSlug = getActingSchoolSlug()

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {setOpen(false)}
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {setOpen(false)}
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const current = groups.flatMap((g) => g.schools).find((s) => s.slug === currentSlug)

  const goToGroup = () => {
    queryClient.clear()
    clearSelectedOrgSlug('/group')
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('switcher.label')}
        className="flex items-center gap-2 px-3 min-h-10 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors max-w-[14rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <Building2 className="w-4 h-4 text-muted-foreground flex-shrink-0" aria-hidden />
        <span className="truncate">{current?.name ?? currentSlug ?? t('switcher.choose')}</span>
        <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" aria-hidden />
      </button>

      {open && (
        <div role="menu" aria-label={t('switcher.label')} className="absolute top-full left-0 mt-1 w-72 max-w-[85vw] bg-white rounded-lg shadow-xl border border-border py-2 z-50 max-h-80 overflow-y-auto">
          <button
            type="button"
            role="menuitem"
            onClick={goToGroup}
            className="w-full flex items-center gap-2 px-4 py-2 min-h-10 text-left text-sm font-medium text-primary hover:bg-muted"
          >
            <LayoutDashboard className="w-4 h-4" aria-hidden />
            {t('switcher.overview')}
          </button>
          <div className="border-t border-border my-1" />
          {groups.length === 0 && <p className="px-4 py-2 text-sm text-muted-foreground">{t('switcher.empty')}</p>}
          {groups.map((g) => (
            <div key={String(g.id)} role="group" aria-label={g.name}>
              {groups.length > 1 && <p className="px-4 pt-1 text-xs font-semibold text-muted-foreground uppercase">{g.name}</p>}
              {g.schools.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (s.slug === currentSlug) {
                      setOpen(false)
                      return
                    }
                    queryClient.clear()
                    selectOrgSlug(s.slug, { to: '/admin', groupRole: g.role, groupId: g.id })
                  }}
                  className="w-full flex items-center justify-between gap-2 px-4 py-2 min-h-10 text-left text-sm hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block font-medium truncate">{s.name}</span>
                    {s.location && <span className="block text-xs text-muted-foreground truncate">{s.location}</span>}
                  </span>
                  {s.slug === currentSlug && <Check className="w-4 h-4 text-primary flex-shrink-0" aria-label={t('switcher.current')} />}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
