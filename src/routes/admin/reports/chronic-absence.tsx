import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { ChronicAbsenceReport } from '@/components/attendance/ChronicAbsenceReport'

export const Route = createFileRoute('/admin/reports/chronic-absence')({
  component: ChronicAbsenceReportPage,
})

function ChronicAbsenceReportPage() {
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Chronic absence</h1>
          <p className="text-muted-foreground">Students whose attendance is below your threshold</p>
        </div>
        <ChronicAbsenceReport />
      </div>
    </AdminLayout>
  )
}
