import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { AbsenteesReport } from '@/components/attendance/AbsenteesReport'

export const Route = createFileRoute('/admin/reports/absentees')({
  component: AbsenteesReportPage,
})

function AbsenteesReportPage() {
  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Absentees</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Students marked absent or late, by date, section and period</p>
      </div>
      <AbsenteesReport />
    </AdminLayout>
  )
}
