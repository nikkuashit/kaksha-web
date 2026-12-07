import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { AbsenteesReport } from '@/components/attendance/AbsenteesReport'

export const Route = createFileRoute('/admin/reports/absentees')({
  component: AbsenteesReportPage,
})

function AbsenteesReportPage() {
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Absentees</h1>
          <p className="text-muted-foreground">Students marked absent or late, by date, section and period</p>
        </div>
        <AbsenteesReport />
      </div>
    </AdminLayout>
  )
}
