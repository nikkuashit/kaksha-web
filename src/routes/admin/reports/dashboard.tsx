import { intlLocale } from '@/lib/locale'
import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { attendanceService } from '@/services/api/attendanceApi'
import { useAdminDashboard, useQuickStats } from '@/hooks/useReports'
import { LineChart } from '@/components/charts'
import type { LineChartSeries, LineChartDataPoint } from '@/components/charts/LineChart'
import { DonutChart } from '@/components/charts'
import type { DonutChartData } from '@/components/charts/DonutChart'
import {
  Loader2,
  Users,
  GraduationCap,
  UserCheck,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  BookOpen,
} from 'lucide-react'
import { format } from 'date-fns'

export const Route = createFileRoute('/admin/reports/dashboard')({
  component: AdminDashboardPage,
})

function AdminDashboardPage() {
  const { data: dashboard, isLoading: isLoadingDashboard } = useAdminDashboard()
  const { data: quickStats, isLoading: isLoadingStats } = useQuickStats()

  // Real weekly attendance trend from the API (no data => honest empty state)
  const { data: weeklyAttendance } = useQuery({
    queryKey: ['reports', 'weekly-attendance-trend'],
    queryFn: () => attendanceService.getWeeklyAnalytics(),
  })

  const attendanceTrendData: LineChartSeries[] = useMemo(() => {
    const breakdown = weeklyAttendance?.daily_breakdown?.filter((d) => d.total > 0) ?? []
    if (breakdown.length === 0) {return []}

    const points: LineChartDataPoint[] = breakdown.map((d) => ({
      label: format(new Date(`${d.date}T00:00:00`), 'EEE'),
      value: d.percentage,
    }))

    return [{
      name: 'Attendance %',
      data: points,
      color: '#22c55e',
    }]
  }, [weeklyAttendance])

  // Prepare fee collection chart
  const feeCollectionData: DonutChartData[] = useMemo(() => {
    if (!dashboard?.fee_stats) {return []}

    return [
      { label: 'Collected', value: dashboard.fee_stats.total_collected, color: '#22c55e' },
      {
        label: 'Pending',
        value: dashboard.fee_stats.total_expected - dashboard.fee_stats.total_collected,
        color: '#f59e0b'
      },
    ]
  }, [dashboard])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(intlLocale(), {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const getTrendIcon = (trend: number) => {
    if (trend > 0) {
      return <TrendingUp className="w-4 h-4 text-green-500" />
    } else if (trend < 0) {
      return <TrendingDown className="w-4 h-4 text-red-500" />
    }
    return null
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard Analytics</h2>
          <p className="text-muted-foreground">
            Comprehensive overview with key metrics, trends, and quick statistics
          </p>
        </div>

        {/* Quick Stats Grid */}
        {isLoadingStats ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : quickStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Students */}
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                {getTrendIcon(quickStats.students.trend)}
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">{quickStats.students.total}</p>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="text-xs text-green-600 mt-2">
                +{quickStats.students.new_this_month} this month
              </p>
            </div>

            {/* Attendance */}
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
                {getTrendIcon(quickStats.attendance.trend)}
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {quickStats.attendance.today_percentage.toFixed(1)}%
              </p>
              <p className="text-sm text-muted-foreground">Today's Attendance</p>
              <p className="text-xs text-muted-foreground mt-2">
                Avg: {quickStats.attendance.month_average.toFixed(1)}%
              </p>
            </div>

            {/* Fee Collection */}
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
                {getTrendIcon(quickStats.fees.trend)}
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {quickStats.fees.collection_percentage.toFixed(1)}%
              </p>
              <p className="text-sm text-muted-foreground">Collection Rate</p>
              <p className="text-xs text-red-600 mt-2">
                {quickStats.fees.overdue_count} overdue
              </p>
            </div>

            {/* Academic Performance */}
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
                {getTrendIcon(quickStats.academics.trend)}
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {quickStats.academics.average_performance.toFixed(1)}%
              </p>
              <p className="text-sm text-muted-foreground">Avg Performance</p>
              <p className="text-xs text-muted-foreground mt-2">
                {quickStats.academics.upcoming_exams} upcoming exams
              </p>
            </div>
          </div>
        )}

        {/* Main Dashboard Content */}
        {isLoadingDashboard ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : dashboard && (
          <>
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                <Users className="w-8 h-8 mb-4 opacity-80" />
                <p className="text-3xl font-bold mb-1">{dashboard.overview.total_students}</p>
                <p className="text-sm opacity-90">Total Students</p>
              </div>

              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                <UserCheck className="w-8 h-8 mb-4 opacity-80" />
                <p className="text-3xl font-bold mb-1">{dashboard.overview.total_staff}</p>
                <p className="text-sm opacity-90">Staff Members</p>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                <BookOpen className="w-8 h-8 mb-4 opacity-80" />
                <p className="text-3xl font-bold mb-1">{dashboard.overview.total_classes}</p>
                <p className="text-sm opacity-90">Total Classes</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-white">
                <Calendar className="w-8 h-8 mb-4 opacity-80" />
                <p className="text-2xl font-bold mb-1">{dashboard.overview.academic_year}</p>
                <p className="text-sm opacity-90">Academic Year</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Attendance Trend */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold mb-4">Weekly Attendance Trend</h3>
                {attendanceTrendData.length > 0 ? (
                  <LineChart
                    series={attendanceTrendData}
                    width={500}
                    height={250}
                    showGrid
                    showArea
                    showDots
                    showLegend={false}
                    yAxisLabel="Percentage"
                    minValue={0}
                    maxValue={100}
                  />
                ) : (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    No data available
                  </div>
                )}
              </div>

              {/* Fee Collection */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold mb-4">Fee Collection Status</h3>
                {feeCollectionData.length > 0 ? (
                  <DonutChart
                    data={feeCollectionData}
                    width={500}
                    height={250}
                    showLegend
                    showLabels
                    formatValue={formatCurrency}
                  />
                ) : (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    No data available
                  </div>
                )}
              </div>
            </div>

            {/* Recent Activities and Upcoming Events */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Activities */}
              <div className="bg-white rounded-lg border border-border overflow-hidden">
                <div className="p-6 border-b border-border">
                  <h3 className="text-lg font-semibold">Recent Activities</h3>
                </div>
                <div className="divide-y divide-border">
                  {dashboard.recent_activities.length > 0 ? (
                    dashboard.recent_activities.map((activity) => (
                      <div key={activity.id} className="p-4 hover:bg-gray-50">
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            activity.type === 'admission' ? 'bg-blue-100' :
                            activity.type === 'payment' ? 'bg-green-100' :
                            activity.type === 'exam' ? 'bg-purple-100' :
                            activity.type === 'attendance' ? 'bg-yellow-100' :
                            'bg-gray-100'
                          }`}>
                            {activity.type === 'admission' && <Users className="w-4 h-4 text-blue-600" />}
                            {activity.type === 'payment' && <DollarSign className="w-4 h-4 text-green-600" />}
                            {activity.type === 'exam' && <BookOpen className="w-4 h-4 text-purple-600" />}
                            {activity.type === 'attendance' && <UserCheck className="w-4 h-4 text-yellow-600" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900">{activity.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(activity.timestamp), 'MMM dd, yyyy HH:mm')}
                              </p>
                              {activity.user_name && (
                                <>
                                  <span className="text-xs text-muted-foreground">•</span>
                                  <p className="text-xs text-muted-foreground">{activity.user_name}</p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-muted-foreground">
                      No recent activities
                    </div>
                  )}
                </div>
              </div>

              {/* Upcoming Events */}
              <div className="bg-white rounded-lg border border-border overflow-hidden">
                <div className="p-6 border-b border-border">
                  <h3 className="text-lg font-semibold">Upcoming Events</h3>
                </div>
                <div className="divide-y divide-border">
                  {dashboard.upcoming_events.length > 0 ? (
                    dashboard.upcoming_events.map((event) => (
                      <div key={event.id} className="p-4 hover:bg-gray-50">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 bg-purple-100 rounded-lg flex flex-col items-center justify-center flex-shrink-0">
                            <span className="text-xs text-purple-600 font-medium">
                              {format(new Date(event.date), 'MMM')}
                            </span>
                            <span className="text-lg font-bold text-purple-600">
                              {format(new Date(event.date), 'dd')}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-gray-900">{event.title}</h4>
                            <p className="text-xs text-muted-foreground mt-1">{event.description}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Clock className="w-3 h-3 text-muted-foreground" />
                              <p className="text-xs text-muted-foreground">
                                {event.time || 'All day'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-muted-foreground">
                      No upcoming events
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-semibold mb-4">Quick Access to Reports</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Link
                  to="/admin/reports/students"
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                >
                  <Users className="w-8 h-8 text-blue-500" />
                  <span className="text-sm font-medium">Students</span>
                </Link>
                <Link
                  to="/admin/reports/attendance"
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                >
                  <UserCheck className="w-8 h-8 text-green-500" />
                  <span className="text-sm font-medium">Attendance</span>
                </Link>
                <Link
                  to="/admin/reports/fees"
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                >
                  <DollarSign className="w-8 h-8 text-yellow-500" />
                  <span className="text-sm font-medium">Fees</span>
                </Link>
                <Link
                  to="/admin/reports/academics"
                  className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                >
                  <GraduationCap className="w-8 h-8 text-purple-500" />
                  <span className="text-sm font-medium">Academics</span>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}
