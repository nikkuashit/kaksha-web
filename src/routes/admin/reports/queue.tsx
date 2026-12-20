import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { ReportQueue } from '@/components/report-tools/ReportQueue'

export const Route = createFileRoute('/admin/reports/queue')({
  component: ReportQueueRoute,
})

function ReportQueueRoute() {
  const { t } = useTranslation('reportTools')
  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t('queuePage.title')}</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">{t('queuePage.subtitle')}</p>
      </div>
      <ReportQueue />
    </AdminLayout>
  )
}
