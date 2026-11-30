import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { useState, useEffect } from 'react'
import {
  GraduationCap,
  FileText,
  IdCard,
  DollarSign,
  Loader2,
} from 'lucide-react'
import { dashboardApi, type DashboardStats } from '../../services/api/dashboardApi'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true)
        const data = await dashboardApi.getStats()
        setStats(data)
        setError(null)
      } catch (err) {
        console.error('Failed to fetch dashboard stats:', err)
        setError('Failed to load dashboard statistics')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  const statCards = [
    { label: 'Active Students', value: stats?.students ?? 0, icon: GraduationCap, color: 'bg-blue-500' },
    { label: 'Grades', value: stats?.grades ?? 0, icon: FileText, color: 'bg-purple-500' },
    { label: 'Sections', value: stats?.sections ?? 0, icon: IdCard, color: 'bg-orange-500' },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard</h2>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your school.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="bg-white rounded-lg border border-border p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Loading...</span>
                  </div>
                ) : error ? (
                  <p className="text-sm text-red-500">Error loading</p>
                ) : (
                  <>
                    <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </>
                )}
              </div>
            )
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-xl font-bold text-foreground mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              to="/admin/students"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <GraduationCap className="w-8 h-8 text-blue-500" />
              <span className="text-sm font-medium">Manage Students</span>
            </Link>
            <Link
              to="/admin/report-cards"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <FileText className="w-8 h-8 text-purple-500" />
              <span className="text-sm font-medium">Report Cards</span>
            </Link>
            <Link
              to="/admin/id-cards"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <IdCard className="w-8 h-8 text-orange-500" />
              <span className="text-sm font-medium">ID Cards</span>
            </Link>
            <Link
              to="/admin/fees"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <DollarSign className="w-8 h-8 text-green-500" />
              <span className="text-sm font-medium">Fees</span>
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
