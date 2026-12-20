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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t('listsPage.title')}</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">{t('listsPage.subtitle')}</p>
      </div>
      <CustomListBuilder />
    </AdminLayout>
  )
}
