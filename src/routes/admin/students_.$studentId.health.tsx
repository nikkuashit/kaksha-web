/**
 * Admin: one student's health record, vaccinations and sick bay log.
 * (`students_` keeps this out of the students list route's Outlet.)
 */
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { AdminHealthPanel } from '../../components/health/AdminHealthPanel'

export const Route = createFileRoute('/admin/students_/$studentId/health')({
  component: StudentHealthPage,
})

function StudentHealthPage() {
  const { studentId } = Route.useParams()
  return (
    <AdminLayout>
      <div className="space-y-6">
        <Link to="/admin/students" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back to students
        </Link>
        <h1 className="text-2xl font-bold">Student health</h1>
        <AdminHealthPanel studentId={studentId} />
      </div>
    </AdminLayout>
  )
}
