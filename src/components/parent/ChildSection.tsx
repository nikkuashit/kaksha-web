import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ParentLayout } from '../layouts/ParentLayout'

/** Page frame for parent child sections that handle their own loading/error states. */
export function ChildSection({ childId, title, children }: { childId: string; title: string; children: ReactNode }) {
  const { t } = useTranslation('parent')
  return (
    <ParentLayout>
      <div className="space-y-5">
        <Link
          to="/parent/child/$childId"
          params={{ childId }}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t('behaviour.back')}
        </Link>
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </ParentLayout>
  )
}
