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
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('bannersPage.title')}</h1>
          <p className="text-muted-foreground">{t('bannersPage.subtitle')}</p>
        </div>
        <BannerManager />
      </div>
    </AdminLayout>
  )
}
