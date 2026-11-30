import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { StatsCard, StatsGrid } from '../../../components/shared'
import { Book, Users, Clock, AlertCircle, BookOpen, DollarSign } from 'lucide-react'
import { toast } from 'sonner'
import { libraryService, type LibraryStats } from '../../../services/api/libraryApi'

export const Route = createFileRoute('/admin/library/')({
  component: LibraryDashboard,
})

function LibraryDashboard() {
  const [stats, setStats] = useState<LibraryStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await libraryService.getDashboardStats()
        setStats(data)
      } catch (error) {
        console.error('Error fetching library stats:', error)
        toast.error('Failed to load library statistics')
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (isLoading) {
    return (
      <AdminLayout title="Library Dashboard">
        <div>Loading statistics...</div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="Library Dashboard">
      <div className="space-y-6">
        <StatsGrid>
          <StatsCard
            title="Total Books"
            value={stats?.total_books || 0}
            icon={Book}
            trend={{ value: 0, isPositive: true }}
          />
          <StatsCard
            title="Total Copies"
            value={stats?.total_copies || 0}
            icon={BookOpen}
            trend={{ value: 0, isPositive: true }}
          />
          <StatsCard
            title="Available Copies"
            value={stats?.available_copies || 0}
            icon={BookOpen}
            variant="success"
          />
          <StatsCard
            title="Issued Copies"
            value={stats?.issued_copies || 0}
            icon={Users}
            variant="info"
          />
          <StatsCard
            title="Active Issues"
            value={stats?.active_issues || 0}
            icon={Clock}
          />
          <StatsCard
            title="Overdue Books"
            value={stats?.overdue_issues || 0}
            icon={AlertCircle}
            variant="error"
          />
          <StatsCard
            title="Pending Reservations"
            value={stats?.pending_reservations || 0}
            icon={BookOpen}
          />
          <StatsCard
            title="Unpaid Fines"
            value={`₹${stats?.unpaid_fines || '0.00'}`}
            icon={DollarSign}
            variant="warning"
          />
        </StatsGrid>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <a href="/admin/library/books" className="block p-3 rounded-lg bg-gray-50 hover:bg-gray-100">
                Manage Books
              </a>
              <a href="/admin/library/issues" className="block p-3 rounded-lg bg-gray-50 hover:bg-gray-100">
                Issue/Return Books
              </a>
              <a href="/admin/library/reports" className="block p-3 rounded-lg bg-gray-50 hover:bg-gray-100">
                View Reports
              </a>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Library Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Categories</span>
                <span className="font-semibold">{stats?.total_categories || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Fines</span>
                <span className="font-semibold">₹{stats?.total_fines || '0.00'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Circulation Rate</span>
                <span className="font-semibold">
                  {stats?.total_copies
                    ? Math.round((stats.issued_copies / stats.total_copies) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
