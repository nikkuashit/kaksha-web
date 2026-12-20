/**
 * Timetable Dashboard Route
 * Admin page for timetable/schedule management overview
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Calendar,
  Clock,
  Users,
  BookOpen,
  FileText,
  TrendingUp,
  AlertCircle,
  CheckCircle,
} from 'lucide-react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { PageHeader, StatsCard, StatsGrid } from '../../../components/shared'
import { Button } from '../../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card'
import {
  useTimetableTemplates,
  usePeriods,
  useSubstitutions,
} from '../../../hooks/useTimetable'
import { SubstitutionStatus } from '../../../types/timetable.types'

export const Route = createFileRoute('/admin/timetable/')({
  component: TimetableDashboard,
})

function TimetableDashboard() {
  // Fetch data for dashboard stats
  const { data: templates = [], isLoading: isLoadingTemplates } = useTimetableTemplates()
  const { data: periods = [], isLoading: isLoadingPeriods } = usePeriods({ is_active: true })
  const { data: substitutionsData, isLoading: isLoadingSubstitutions } = useSubstitutions({
    status: SubstitutionStatus.PENDING,
  })

  const substitutions = substitutionsData?.results || []
  const isLoading = isLoadingTemplates || isLoadingPeriods || isLoadingSubstitutions

  // Calculate stats
  const stats = {
    totalTemplates: templates.length,
    activeTemplates: templates.filter((t) => t.is_active).length,
    totalPeriods: periods.length,
    pendingSubstitutions: substitutions.length,
  }

  // Quick actions
  const quickActions = [
    {
      title: 'Manage Periods',
      description: 'Define and organize class periods',
      icon: Clock,
      href: '/admin/timetable/periods',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Timetable Templates',
      description: 'Create and manage timetable templates',
      icon: FileText,
      href: '/admin/timetable/templates',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Section Timetables',
      description: 'View and edit section-wise schedules',
      icon: Calendar,
      href: '/admin/timetable/section-timetable',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Substitutions',
      description: 'Manage teacher substitutions',
      icon: Users,
      href: '/admin/timetable/substitutions',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },    {
      title: 'Teachers by period',
      description: 'Who teaches what, who is free, and any clash',
      icon: Users,
      href: '/admin/timetable/matrix',
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
    },
    {
      title: 'Where is a student?',
      description: 'For the gate and office: where a student should be now',
      icon: AlertCircle,
      href: '/admin/timetable/locate',
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
    },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          title="Timetable Management"
          description="Manage school schedules, periods, and substitutions"
        >
          <Link to="/admin/timetable/section-timetable">
            <Button>
              <Calendar className="h-4 w-4 mr-2" />
              View Timetables
            </Button>
          </Link>
        </PageHeader>

        {/* Stats Grid */}
        <StatsGrid>
          <StatsCard
            label="Total Templates"
            value={stats.totalTemplates}
            icon={FileText}
            description="Timetable templates"
            loading={isLoading}
          />
          <StatsCard
            label="Active Templates"
            value={stats.activeTemplates}
            icon={CheckCircle}
            description="Currently in use"
            loading={isLoading}
          />
          <StatsCard
            label="Class Periods"
            value={stats.totalPeriods}
            icon={Clock}
            description="Defined periods"
            loading={isLoading}
          />
          <StatsCard
            label="Pending Substitutions"
            value={stats.pendingSubstitutions}
            icon={AlertCircle}
            description="Awaiting approval"
            loading={isLoading}
            variant={stats.pendingSubstitutions > 0 ? 'warning' : 'default'}
          />
        </StatsGrid>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link key={action.href} to={action.href}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardHeader>
                      <div className={`w-12 h-12 rounded-lg ${action.bgColor} flex items-center justify-center mb-2`}>
                        <Icon className={`h-6 w-6 ${action.color}`} />
                      </div>
                      <CardTitle className="text-base">{action.title}</CardTitle>
                      <CardDescription>{action.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Recent Activity / Tips */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Getting Started
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm">
                <h4 className="font-medium mb-1">1. Define Periods</h4>
                <p className="text-muted-foreground">
                  Start by setting up your class periods with timings
                </p>
              </div>
              <div className="text-sm">
                <h4 className="font-medium mb-1">2. Create Template</h4>
                <p className="text-muted-foreground">
                  Create a timetable template for the academic year
                </p>
              </div>
              <div className="text-sm">
                <h4 className="font-medium mb-1">3. Assign Classes</h4>
                <p className="text-muted-foreground">
                  Fill in subjects and teachers for each section
                </p>
              </div>
              <div className="text-sm">
                <h4 className="font-medium mb-1">4. Manage Substitutions</h4>
                <p className="text-muted-foreground">
                  Handle teacher absences with substitution management
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Pending Substitutions
              </CardTitle>
              <CardDescription>
                {stats.pendingSubstitutions} substitutions awaiting approval
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.pendingSubstitutions === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
                  <p>No pending substitutions</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {substitutions.slice(0, 5).map((sub) => (
                    <div key={sub.id} className="flex items-start gap-3 text-sm">
                      <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium">{sub.substitute_teacher_name}</p>
                        <p className="text-muted-foreground text-xs">
                          Replacing {sub.original_teacher_name} on {sub.date}
                        </p>
                      </div>
                    </div>
                  ))}
                  {stats.pendingSubstitutions > 5 && (
                    <Link to="/admin/timetable/substitutions">
                      <Button variant="link" className="p-0 h-auto">
                        View all {stats.pendingSubstitutions} substitutions
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  )
}
