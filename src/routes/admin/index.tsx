import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { useState, useEffect } from 'react'
import {
  FileText,
  Image,
  Menu,
  File,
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
    { label: 'Total Pages', value: stats?.pages ?? 0, icon: FileText, color: 'bg-blue-500' },
    { label: 'Galleries', value: stats?.galleries ?? 0, icon: Image, color: 'bg-green-500' },
    { label: 'Menu Items', value: stats?.menuItems ?? 0, icon: Menu, color: 'bg-purple-500' },
    { label: 'Documents', value: stats?.documents ?? 0, icon: File, color: 'bg-orange-500' },
  ]

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard</h2>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your content.</p>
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
            <a
              href="/admin/content"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <FileText className="w-8 h-8 text-blue-500" />
              <span className="text-sm font-medium">Manage Pages</span>
            </a>
            <a
              href="/admin/galleries"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <Image className="w-8 h-8 text-green-500" />
              <span className="text-sm font-medium">Manage Galleries</span>
            </a>
            <a
              href="/admin/navigation"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <Menu className="w-8 h-8 text-purple-500" />
              <span className="text-sm font-medium">Manage Menus</span>
            </a>
            <a
              href="/admin/content"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <File className="w-8 h-8 text-orange-500" />
              <span className="text-sm font-medium">Manage Documents</span>
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
