/**
 * School Switcher
 * super_admin only: pick which organization's data the admin panel shows.
 * Regular school_admin/staff users are locked to their own org (via
 * IsSameTenant on the backend) and don't see this at all.
 */
import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Building2, ChevronDown, Check } from 'lucide-react'
import { tenantsService } from '../../services/api/tenantsApi'
import { getCurrentOrgSlug, selectOrgSlug } from '../../lib/orgSlug'

export function SchoolSwitcher() {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const currentSlug = getCurrentOrgSlug()

  const { data: organizations } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => tenantsService.getOrganizations(),
  })

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const current = organizations?.find((org) => org.slug === currentSlug)

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors"
      >
        <Building2 className="w-4 h-4 text-muted-foreground" />
        <span>{current?.name || 'Select School'}</span>
        <ChevronDown className="w-4 h-4 text-muted-foreground" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-72 max-w-[85vw] bg-white rounded-lg shadow-xl border border-border py-2 z-50 max-h-80 overflow-y-auto">
          {(organizations || []).length === 0 && (
            <p className="px-4 py-2 text-sm text-muted-foreground">No organizations found.</p>
          )}
          {(organizations || []).map((org) => (
            <button
              key={org.id}
              onClick={() => selectOrgSlug(org.slug)}
              className="w-full flex items-center justify-between gap-2 px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
            >
              <div>
                <p className="font-medium text-foreground">{org.name}</p>
                <p className="text-xs text-muted-foreground">{org.slug}</p>
              </div>
              {org.slug === currentSlug && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
