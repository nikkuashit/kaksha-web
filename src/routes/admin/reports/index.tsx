import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useExportReport } from '@/hooks/useReports'
import type { ReportFormat } from '@/types/reports.types'
import { toast } from 'sonner'
import {
  Users,
  UserCheck,
  DollarSign,
  GraduationCap,
  BarChart3,
  FileText,
  TrendingUp,
  Calendar,
  UserX,
  AlertTriangle,
} from 'lucide-react'

export const Route = createFileRoute('/admin/reports/')({
  component: ReportsIndex,
})

interface ReportCard {
  title: string
  description: string
  icon: typeof Users
  color: string
  href: string
  badge?: string
}

function ReportsIndex() {
  const exportMutation = useExportReport()

  // Staff directory + attendance summary (admin only; this month by default)
  const exportStaff = async (format: ReportFormat) => {
    try {
      const result = await exportMutation.mutateAsync({ report_type: 'staff', format, filters: {} })
      const link = document.createElement('a')
      link.href = result.file_url
      link.download = result.file_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success(`Staff report exported as ${format.toUpperCase()}`)
    } catch {
      toast.error('Failed to export staff report')
    }
  }

  const reportCategories: ReportCard[] = [
    {
      title: 'Student Reports',
      description: 'View student lists, profiles, and enrollment summaries',
      icon: Users,
      color: 'bg-blue-500',
      href: '/admin/reports/students',
    },
    {
      title: 'Attendance Reports',
      description: 'Daily, monthly attendance reports and low attendance alerts',
      icon: UserCheck,
      color: 'bg-green-500',
      href: '/admin/reports/attendance',
    },
    {
      title: 'Absentees',
      description: 'Who was absent or late on a day, by section and period, with CSV download',
      icon: UserX,
      color: 'bg-red-500',
      href: '/admin/reports/absentees',
    },
    {
      title: 'Chronic Absence',
      description: 'Students whose attendance is below your threshold, with days missed in a row',
      icon: AlertTriangle,
      color: 'bg-orange-500',
      href: '/admin/reports/chronic-absence',
    },
    {
      title: 'Fee Reports',
      description: 'Collection summary, pending fees, payment history, and defaulters',
      icon: DollarSign,
      color: 'bg-yellow-500',
      href: '/admin/reports/fees',
    },
    {
      title: 'Academic Reports',
      description: 'Exam results, student progress, subject analysis, and grade distribution',
      icon: GraduationCap,
      color: 'bg-purple-500',
      href: '/admin/reports/academics',
    },
    {
      title: 'Dashboard Analytics',
      description: 'Comprehensive overview with key metrics and quick stats',
      icon: BarChart3,
      color: 'bg-indigo-500',
      href: '/admin/reports/dashboard',
    },
  ]

  const quickActions = [
    {
      title: 'Generate Custom Report',
      icon: FileText,
      color: 'text-blue-500',
      description: 'Create a custom report with selected filters',
    },
    {
      title: 'View Trends',
      icon: TrendingUp,
      color: 'text-green-500',
      description: 'Analyze trends over time',
    },
    {
      title: 'Schedule Reports',
      icon: Calendar,
      color: 'text-purple-500',
      description: 'Set up automated report generation',
    },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Reports & Analytics</h2>
          <p className="text-muted-foreground">
            Access comprehensive reports and analytics for students, attendance, fees, and academics
          </p>
        </div>

        {/* Report Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportCategories.map((category) => {
            const Icon = category.icon
            return (
              <Link
                key={category.href}
                to={category.href}
                className="group"
              >
                <div className="bg-white rounded-lg border border-border p-6 hover:shadow-lg transition-all duration-200 hover:border-primary/50 h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 ${category.color} rounded-lg flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    {category.badge && (
                      <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                        {category.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                    {category.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {category.description}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-xl font-bold text-foreground mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <button
                  key={action.title}
                  className="flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex-shrink-0">
                    <Icon className={`w-6 h-6 ${action.color}`} />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground mb-1">{action.title}</h4>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Staff report export */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-xl font-bold text-foreground mb-1">Staff Report</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Staff directory with this month's attendance summary (present, half-day, absent, leave, hours worked).
          </p>
          <div className="flex gap-2">
            {(['pdf', 'excel', 'csv'] as ReportFormat[]).map((f) => (
              <button
                key={f}
                onClick={() => exportStaff(f)}
                disabled={exportMutation.isPending}
                className="px-4 py-2 border border-border rounded-lg hover:bg-gray-50 text-sm disabled:opacity-50"
              >
                Export {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-2">Export Reports</h3>
            <p className="text-sm text-blue-700">
              All reports can be exported to PDF, Excel, or CSV formats for easy sharing and analysis.
            </p>
          </div>
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <h3 className="font-semibold text-green-900 mb-2">Real-time Data</h3>
            <p className="text-sm text-green-700">
              Reports are generated with the latest data from the system, ensuring accuracy and timeliness.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
