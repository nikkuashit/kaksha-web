import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { BannerManager } from '@/components/report-tools/BannerManager'

export const Route = createFileRoute('/admin/reports/banners')({
  component: BannersRoute,
})

function BannersRoute() {
  const { t } = useTranslation('reportTools')
  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t('bannersPage.title')}</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">{t('bannersPage.subtitle')}</p>
      </div>
      <BannerManager />
    </AdminLayout>
  )
}
