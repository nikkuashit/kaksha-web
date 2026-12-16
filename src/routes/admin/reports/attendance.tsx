import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useState, useMemo } from 'react'
import {
  useDailyAttendanceReport,
  useMonthlyAttendanceSummary,
  useLowAttendanceAlerts,
  useExportReport,
} from '@/hooks/useReports'
import { AttendanceReportFilters, ReportFormat } from '@/types/reports.types'
import { LineChart } from '@/components/charts'
import type { LineChartSeries, LineChartDataPoint } from '@/components/charts/LineChart'
import { DonutChart } from '@/components/charts'
import type { DonutChartData } from '@/components/charts/DonutChart'
import {
  Download,
  Filter,
  Loader2,
  UserCheck,
  UserX,
  Clock,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'

export const Route = createFileRoute('/admin/reports/attendance')({
  component: AttendanceReportsPage,
})

function AttendanceReportsPage() {
  const [filters, setFilters] = useState<AttendanceReportFilters>({
    date_from: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    date_to: format(new Date(), 'yyyy-MM-dd'),
  })
  const [showFilters, setShowFilters] = useState(false)
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  const { data: dailyReport, isLoading: isLoadingDaily } = useDailyAttendanceReport(selectedDate)
  const { data: monthlySummary, isLoading: isLoadingMonthly } = useMonthlyAttendanceSummary()
  const { data: lowAttendanceAlerts, isLoading: isLoadingAlerts } = useLowAttendanceAlerts(filters)
  const exportMutation = useExportReport()

  const handleExport = async (format: ReportFormat) => {
    try {
      const result = await exportMutation.mutateAsync({
        report_type: 'attendance',
        format,
        filters,
      })

      const link = document.createElement('a')
      link.href = result.file_url
      link.download = result.file_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast.success(`Report exported successfully as ${format.toUpperCase()}`)
    } catch (err) {
      toast.error('Failed to export report')
      console.error('Export error:', err)
    }
  }

  // Prepare line chart data for monthly trend
  const trendChartData: LineChartSeries[] = useMemo(() => {
    if (!monthlySummary?.daily_breakdown) {return []}

    const data: LineChartDataPoint[] = monthlySummary.daily_breakdown.map(day => ({
      label: format(new Date(day.date), 'MMM dd'),
      value: day.percentage,
    }))

    return [{
      name: 'Attendance %',
      data,
      color: '#3b82f6',
    }]
  }, [monthlySummary])

  // Prepare donut chart data for daily breakdown
  const dailyDistributionData: DonutChartData[] = useMemo(() => {
    if (!dailyReport) {return []}

    return [
      { label: 'Present', value: dailyReport.present, color: '#22c55e' },
      { label: 'Absent', value: dailyReport.absent, color: '#ef4444' },
      { label: 'Late', value: dailyReport.late, color: '#f59e0b' },
      { label: 'Excused', value: dailyReport.excused, color: '#3b82f6' },
    ]
  }, [dailyReport])

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">Attendance Reports</h2>
            <p className="text-muted-foreground">
              View daily, monthly attendance reports, trends, and low attendance alerts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-gray-50"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <div className="relative group">
              <button
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                disabled={exportMutation.isPending}
              >
                {exportMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Export
              </button>
              <div className="absolute right-0 mt-2 w-40 bg-white border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={() => handleExport('pdf')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 first:rounded-t-lg"
                >
                  Export as PDF
                </button>
                <button
                  onClick={() => handleExport('excel')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50"
                >
                  Export as Excel
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 last:rounded-b-lg"
                >
                  Export as CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Daily Summary Cards */}
        {isLoadingDaily ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : dailyReport && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">{dailyReport.present}</p>
              <p className="text-sm text-muted-foreground">Present</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                  <UserX className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">{dailyReport.absent}</p>
              <p className="text-sm text-muted-foreground">Absent</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">{dailyReport.late}</p>
              <p className="text-sm text-muted-foreground">Late</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {dailyReport.attendance_percentage.toFixed(1)}%
              </p>
              <p className="text-sm text-muted-foreground">Attendance Rate</p>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Trend Chart */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Monthly Attendance Trend</h3>
            {isLoadingMonthly ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : trendChartData.length > 0 ? (
              <LineChart
                series={trendChartData}
                width={500}
                height={300}
                showGrid
                showArea
                showDots
                showLegend={false}
                yAxisLabel="Percentage"
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>

          {/* Daily Distribution Chart */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Today's Attendance Distribution</h3>
            {isLoadingDaily ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : dailyDistributionData.length > 0 ? (
              <DonutChart
                data={dailyDistributionData}
                width={500}
                height={300}
                showLegend
                showLabels
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Low Attendance Alerts */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="p-6 border-b border-border flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500" />
            <h3 className="text-lg font-semibold">Low Attendance Alerts</h3>
            {lowAttendanceAlerts && (
              <span className="ml-auto text-sm text-muted-foreground">
                {lowAttendanceAlerts.total_alerts} students
              </span>
            )}
          </div>

          {isLoadingAlerts ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : lowAttendanceAlerts && lowAttendanceAlerts.alerts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Class
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Attendance %
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Absent Days
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {lowAttendanceAlerts.alerts.map((alert) => (
                    <tr key={alert.student_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{alert.student_name}</div>
                        <div className="text-xs text-gray-500">{alert.admission_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {alert.class_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          alert.attendance_percentage < alert.threshold
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {alert.attendance_percentage.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {alert.absent_days} / {alert.total_days}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {alert.parent_contact || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-muted-foreground">
              No low attendance alerts
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
