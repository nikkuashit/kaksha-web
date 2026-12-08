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
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('queuePage.title')}</h1>
          <p className="text-muted-foreground">{t('queuePage.subtitle')}</p>
        </div>
        <ReportQueue />
      </div>
    </AdminLayout>
  )
}
