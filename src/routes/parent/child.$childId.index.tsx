/**
 * Child Detail Page
 * Individual child dashboard with tabs for different sections
 */

import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { useChildDashboard } from '../../hooks/useParentDashboard'
import { QuickStats } from '../../components/parent'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { Badge } from '../../components/ui/badge'
import { ErrorState } from '../../components/ui/error-state'
import { SkeletonCard } from '../../components/ui/loading-skeleton'
import {
  GraduationCap,
  ArrowLeft,
  ClipboardCheck,
  FileSpreadsheet,
  CreditCard,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { MyHouseCard } from '../../components/admin/campus/MyHouseCard'
import { ChildLeaveCard } from '../../components/studentLeave/ChildLeaveCard'

export const Route = createFileRoute('/parent/child/$childId/')({
  component: ChildDetailPage,
})

function ChildDetailPage() {
  const { childId } = Route.useParams()
  const navigate = useNavigate()
  const { t } = useTranslation('parent')
  const { data, isLoading, isError, refetch } = useChildDashboard(childId)

  if (isLoading) {
    return (
      <ParentLayout>
        <div className="space-y-4 py-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </ParentLayout>
    )
  }

  if (isError || !data) {
    return (
      <ParentLayout>
        <ErrorState
          title="Could not load your child's details"
          description="Please check your internet connection and try again."
          onRetry={() => refetch()}
        />
      </ParentLayout>
    )
  }

  const { student, attendance, academics, fees } = data
  const initials = student.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate({ to: '/parent' })}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>

        {/* Student Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              {student.photo_url ? (
                <img
                  src={student.photo_url}
                  alt={student.name}
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <span className="text-2xl font-bold">{initials}</span>
              )}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{student.name}</h1>
              <div className="flex items-center gap-3 mt-2 text-blue-100">
                <span className="flex items-center gap-1">
                  <GraduationCap className="w-4 h-4" />
                  {student.grade || 'N/A'}
                  {student.section ? `-${student.section}` : ''}
                </span>
                <span>Adm. No: {student.admission_number}</span>
              </div>
            </div>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              Active
            </Badge>
          </div>
        </div>

        <MyHouseCard studentId={childId} />

        {/* Quick Stats */}
        <QuickStats
          attendancePercentage={attendance.current_month_percentage}
          averageGrade={academics.overall_average}
          pendingFees={fees.pending_amount}
          totalDays={attendance.total_days}
          presentDays={attendance.present_days}
        />

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="attendance">
              <ClipboardCheck className="w-4 h-4 mr-2" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="academics">
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Academics
            </TabsTrigger>
            <TabsTrigger value="fees">
              <CreditCard className="w-4 h-4 mr-2" />
              Fees
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  View detailed information by selecting the tabs above.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Link
                    to="/parent/child/$childId/attendance"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <ClipboardCheck className="w-6 h-6 text-emerald-600 mb-2" />
                    <div className="font-medium">View Full Attendance</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Monthly trends and absences
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/academics"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <FileSpreadsheet className="w-6 h-6 text-blue-600 mb-2" />
                    <div className="font-medium">View Full Academics</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Exam results and performance
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/fees"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <CreditCard className="w-6 h-6 text-amber-600 mb-2" />
                    <div className="font-medium">View Full Fees</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Payment history and breakdown
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/timetable"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <GraduationCap className="w-6 h-6 text-indigo-600 mb-2" />
                    <div className="font-medium">View Timetable</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Weekly class schedule
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/documents"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <FileSpreadsheet className="w-6 h-6 text-rose-600 mb-2" />
                    <div className="font-medium">Documents</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Report cards, certificates, receipts (PDF)
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/health"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <ClipboardCheck className="w-6 h-6 text-red-600 mb-2" />
                    <div className="font-medium">Health information</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Allergies, conditions, emergency contact
                    </div>
                  </Link>
                  <Link
                    to="/parent/child/$childId/behaviour"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <FileSpreadsheet className="w-6 h-6 text-emerald-600 mb-2" />
                    <div className="font-medium">{t('behaviour.card')}</div>
                    <div className="text-sm text-muted-foreground mt-1">{t('behaviour.cardBody')}</div>
                  </Link>
                  <ChildLeaveCard childId={childId} />
                  <Link
                    to="/parent/child/$childId/vaccinations"
                    params={{ childId }}
                    className="p-4 border border-border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <ClipboardCheck className="w-6 h-6 text-sky-600 mb-2" />
                    <div className="font-medium">{t('vaccinations.card')}</div>
                    <div className="text-sm text-muted-foreground mt-1">{t('vaccinations.cardBody')}</div>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance">
            <div className="text-center py-8 text-muted-foreground">
              <Link
                to="/parent/child/$childId/attendance"
                params={{ childId }}
                className="text-blue-600 hover:underline"
              >
                Click here to view full attendance details
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="academics">
            <div className="text-center py-8 text-muted-foreground">
              <Link
                to="/parent/child/$childId/academics"
                params={{ childId }}
                className="text-blue-600 hover:underline"
              >
                Click here to view full academic details
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="fees">
            <div className="text-center py-8 text-muted-foreground">
              <Link
                to="/parent/child/$childId/fees"
                params={{ childId }}
                className="text-blue-600 hover:underline"
              >
                Click here to view full fee details
              </Link>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ParentLayout>
  )
}
