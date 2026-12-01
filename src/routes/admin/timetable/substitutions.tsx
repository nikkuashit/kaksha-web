/**
 * Admin: teacher substitutions (list, request, approve, complete, cancel)
 */
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { PageHeader } from '../../../components/shared'
import { Button } from '../../../components/ui/button'
import { SubstitutionsPanel } from '../../../components/timetable/SubstitutionsPanel'

export const Route = createFileRoute('/admin/timetable/substitutions')({
  component: SubstitutionsPage,
})

function SubstitutionsPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader title="Substitutions" description="Manage teacher substitutions">
          <Link to="/admin/timetable">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
          </Link>
        </PageHeader>
        <SubstitutionsPanel />
      </div>
    </AdminLayout>
  )
}
