/**
 * Admin: one student's detail page. Header with the alert strip, then Guardians and the
 * pickup summary for gate staff. School staff read; only school admins change anything.
 * (`students_` keeps this out of the students list route's Outlet.)
 */
import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, HeartPulse, User } from 'lucide-react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { academicsService } from '../../services/api/academicsApi'
import { StudentAlertStrip } from '../../components/admin/students/StudentAlertStrip'
import { StudentChronicFlag } from '../../components/report-tools/ChronicAbsenceNotice'
import { GuardiansPanel } from '../../components/admin/students/GuardiansPanel'
import { PickupSummaryCard } from '../../components/admin/students/PickupSummaryCard'
import { BehaviourPanel } from '../../components/conduct/BehaviourPanel'
import { StudentNotificationsPanel } from '../../components/hub/StudentNotificationsPanel'

export const Route = createFileRoute('/admin/students_/$studentId/')({
  component: StudentDetailPage,
})

function StudentDetailPage() {
  const { studentId } = Route.useParams()
  const { user } = useAuth()
  const { t } = useTranslation(['nav', 'hub'])
  const isAdmin = user?.role === 'school_admin' || user?.role === 'super_admin'
  // behaviour log: admin and counsellor; alert strip and guardians are for admin/staff
  const canBehaviour = isAdmin || user?.role === 'counsellor'
  const showAlerts = isAdmin || user?.role === 'school_staff'
  // alerts sent to this student's family: admin, and class teachers (the API refuses other teachers)
  const canNotifications = showAlerts
  const { data: student, isLoading, isError, refetch } = useQuery({
    queryKey: ['student', studentId],
    queryFn: () => academicsService.getStudent(studentId),
    retry: false,
  })

  return (
    <AdminLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <Link to="/admin/students" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Back to students
        </Link>

        {isLoading && <SkeletonCard />}
        {isError && <ErrorState title="Could not load this student" description="The student may have been deleted." onRetry={() => refetch()} />}

        {student && (
          <>
            <header className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-3">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full overflow-hidden bg-muted flex items-center justify-center">
                  {student.current_photo?.image_url ? (
                    <img src={student.current_photo.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
                <div className="flex-1">
                  <h1 className="text-2xl font-bold text-foreground">
                    {student.first_name} {student.last_name}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    {student.admission_number}
                    {student.section_name ? `, ${student.section_name}` : ''}
                    {student.roll_number ? `, roll ${student.roll_number}` : ''}
                  </p>
                </div>
                {isAdmin && (
                  <Link
                    to="/admin/students/$studentId/health"
                    params={{ studentId }}
                    className="inline-flex items-center gap-1 text-sm text-primary"
                  >
                    <HeartPulse className="w-4 h-4" aria-hidden="true" /> Health
                  </Link>
                )}
              </div>
              {showAlerts && <StudentAlertStrip studentId={studentId} canManage={isAdmin} />}
              {showAlerts && <StudentChronicFlag studentId={studentId} />}
            </header>

            <Tabs defaultValue="guardians">
              <TabsList>
                <TabsTrigger value="guardians">Guardians</TabsTrigger>
                <TabsTrigger value="pickup">Pickup</TabsTrigger>
                {canBehaviour && <TabsTrigger value="behaviour">{t('nav:wellbeing.behaviour.tab')}</TabsTrigger>}
                {canNotifications && <TabsTrigger value="notifications">{t('hub:student.tab')}</TabsTrigger>}
              </TabsList>
              <TabsContent value="guardians" className="mt-4">
                <GuardiansPanel studentId={studentId} canEdit={isAdmin} />
              </TabsContent>
              <TabsContent value="pickup" className="mt-4">
                <PickupSummaryCard studentId={studentId} />
              </TabsContent>
              {canBehaviour && (
                <TabsContent value="behaviour" className="mt-4">
                  <BehaviourPanel studentId={studentId} privileged />
                </TabsContent>
              )}
              {canNotifications && (
                <TabsContent value="notifications" className="mt-4">
                  <StudentNotificationsPanel studentId={studentId} />
                </TabsContent>
              )}
            </Tabs>
          </>
        )}
      </div>
    </AdminLayout>
  )
}
