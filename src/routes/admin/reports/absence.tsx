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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t('absencePage.title')}</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">{t('absencePage.subtitle')}</p>
      </div>
      <AbsenceReportPanel />
    </AdminLayout>
  )
}
