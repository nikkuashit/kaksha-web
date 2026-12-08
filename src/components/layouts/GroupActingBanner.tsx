/**
 * Slim banner shown while a group_admin works inside one school:
 * "Viewing <School> as group owner" (+ read-only for viewers) and a way back.
 * Doubles as the app-wide read-only notice.
 */
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Eye } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useBranding } from '../../lib/branding'
import { clearSelectedOrgSlug, getActingSchoolSlug } from '../../lib/orgSlug'
import { useMyGroups } from '../../hooks/useGroups'

export function GroupActingBanner() {
  const { user } = useAuth()
  const slug = getActingSchoolSlug()
  // Hooks that need providers live in the inner component, so other roles pay nothing.
  return user?.role === 'group_admin' && slug ? <Banner slug={slug} /> : null
}

function Banner({ slug }: { slug: string }) {
  const { t } = useTranslation('groups')
  const { readOnly } = useAuth()
  const queryClient = useQueryClient()
  const { schoolName } = useBranding()
  const { data: groups = [] } = useMyGroups()

  const known = groups.flatMap((g) => g.schools).find((s) => s.slug === slug)?.name
  const school = known ?? (schoolName || slug)
  const role = t(readOnly ? 'role.viewerLower' : 'role.ownerLower')

  return (
    <div
      role="status"
      data-testid="group-acting-banner"
      className={`flex flex-wrap items-center justify-between gap-2 px-4 md:px-6 py-1.5 text-sm border-b ${
        readOnly ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-primary/5 border-primary/20 text-foreground'
      }`}
    >
      <p className="flex items-center gap-2 min-w-0">
        {readOnly && <Eye className="w-4 h-4 flex-shrink-0" aria-hidden />}
        <span>{t('banner.viewing', { school, role })}</span>
        {readOnly && <span className="font-semibold">{t('banner.readOnly')}</span>}
      </p>
      <button
        type="button"
        onClick={() => {
          queryClient.clear()
          clearSelectedOrgSlug('/group')
        }}
        className="inline-flex items-center gap-1.5 px-2 min-h-8 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden />
        {t('banner.back')}
      </button>
    </div>
  )
}
