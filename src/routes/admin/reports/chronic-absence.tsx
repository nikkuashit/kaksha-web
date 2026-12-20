import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { ChronicAbsenceReport } from '@/components/attendance/ChronicAbsenceReport'

export const Route = createFileRoute('/admin/reports/chronic-absence')({
  component: ChronicAbsenceReportPage,
})

function ChronicAbsenceReportPage() {
  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Chronic absence</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Students whose attendance is below your threshold</p>
      </div>
      <ChronicAbsenceReport />
    </AdminLayout>
  )
}
