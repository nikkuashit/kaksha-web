import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Upload } from 'lucide-react'
import { useStudentCount } from '../../../hooks/useOnboarding'

/** Prominent dashboard card for brand-new schools (no students yet). Renders nothing otherwise. */
export function OnboardingCard() {
  const { t } = useTranslation('onboarding')
  const { data } = useStudentCount()
  if (data !== 0) {return null}
  return (
    <div className="mx-4 mt-4 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Upload className="mt-1 h-5 w-5 text-primary" aria-hidden />
        <div>
          <h2 className="font-semibold text-foreground">{t('card.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('card.body')}</p>
        </div>
      </div>
      <Link to="/admin/onboarding" className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        {t('card.cta')}
      </Link>
    </div>
  )
}
