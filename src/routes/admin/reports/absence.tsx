import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { AbsenceReportPanel } from '@/components/report-tools/AbsenceReportPanel'

export const Route = createFileRoute('/admin/reports/absence')({
  component: AbsenceReportRoute,
})

function AbsenceReportRoute() {
  const { t } = useTranslation('reportTools')
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">{t('absencePage.title')}</h1>
          <p className="text-muted-foreground">{t('absencePage.subtitle')}</p>
        </div>
        <AbsenceReportPanel />
      </div>
    </AdminLayout>
  )
}
