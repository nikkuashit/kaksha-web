import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { CustomListBuilder } from '@/components/report-tools/CustomListBuilder'

export const Route = createFileRoute('/admin/reports/custom-lists')({
  component: CustomListsRoute,
})

function CustomListsRoute() {
  const { t } = useTranslation('reportTools')
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('listsPage.title')}</h1>
          <p className="text-muted-foreground">{t('listsPage.subtitle')}</p>
        </div>
        <CustomListBuilder />
      </div>
    </AdminLayout>
  )
}
