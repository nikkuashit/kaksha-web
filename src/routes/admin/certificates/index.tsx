/**
 * Admin Certificate Dashboard
 *
 * Overview of certificate system with stats and quick actions
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { useCertificateStats, usePendingRequests } from '../../../hooks/useCertificates'
import {
  Award,
  FileCheck,
  FileX,
  Clock,
  CheckCircle,
  Loader2,
  FileText,
  Settings,
  ListChecks,
  FileStack,
} from 'lucide-react'

export const Route = createFileRoute('/admin/certificates/')({
  component: CertificateDashboard,
})

function CertificateDashboard() {
  const { data: stats, isLoading: statsLoading } = useCertificateStats()
  const { data: pendingRequests, isLoading: requestsLoading } = usePendingRequests()

  const statCards = [
    {
      label: 'Total Issued',
      value: stats?.total_issued ?? 0,
      icon: Award,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      label: 'Valid Certificates',
      value: stats?.valid_certificates ?? 0,
      icon: FileCheck,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      label: 'Pending Requests',
      value: stats?.pending_requests ?? 0,
      icon: Clock,
      color: 'bg-yellow-500',
      textColor: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
    },
    {
      label: 'Revoked',
      value: stats?.revoked_certificates ?? 0,
      icon: FileX,
      color: 'bg-red-500',
      textColor: 'text-red-600',
      bgColor: 'bg-red-100',
    },
  ]

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Digital Certificates</h1>
          <p className="text-muted-foreground">
            Manage certificate templates, requests, and issuance with QR verification
          </p>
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
                  <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${stat.textColor}`} />
                  </div>
                </div>
                {statsLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Loading...</span>
                  </div>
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

        {/* Today's Activity */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Today's Activity</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Certificates Issued</span>
                {statsLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                ) : (
                  <span className="font-semibold text-foreground">{stats?.issued_today ?? 0}</span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Verifications</span>
                {statsLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                ) : (
                  <span className="font-semibold text-foreground">{stats?.verified_today ?? 0}</span>
                )}
              </div>
            </div>
          </div>

          {/* Certificates by Type */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Certificates by Type</h3>
            {statsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : stats?.by_type && stats.by_type.length > 0 ? (
              <div className="space-y-2">
                {stats.by_type.map((item) => (
                  <div key={item.template__certificate_type} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">
                      {item.template__certificate_type.replace('_', ' ')}
                    </span>
                    <span className="font-semibold text-foreground">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No certificates issued yet</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-xl font-bold text-foreground mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              to="/admin/certificates/requests"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <Clock className="w-8 h-8 text-yellow-500" />
              <span className="text-sm font-medium text-center">Pending Requests</span>
              {!requestsLoading && pendingRequests && pendingRequests.length > 0 && (
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                  {pendingRequests.length}
                </span>
              )}
            </Link>

            <Link
              to="/admin/certificates/issued"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <CheckCircle className="w-8 h-8 text-green-500" />
              <span className="text-sm font-medium text-center">Issued Certificates</span>
            </Link>

            <Link
              to="/admin/certificates/templates"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <Settings className="w-8 h-8 text-blue-500" />
              <span className="text-sm font-medium text-center">Templates</span>
            </Link>

            <Link
              to="/admin/certificates/requests"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <ListChecks className="w-8 h-8 text-purple-500" />
              <span className="text-sm font-medium text-center">All Requests</span>
            </Link>

            <Link
              to="/admin/certificates/register"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <FileStack className="w-8 h-8 text-indigo-500" />
              <span className="text-sm font-medium text-center">TC and CC Register</span>
            </Link>

            <Link
              to="/admin/certificates/udise"
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              <FileText className="w-8 h-8 text-teal-500" />
              <span className="text-sm font-medium text-center">UDISE+-style Export</span>
            </Link>
          </div>
        </div>

        {/* Recent Pending Requests */}
        {!requestsLoading && pendingRequests && pendingRequests.length > 0 && (
          <div className="bg-white rounded-lg border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-foreground">Recent Pending Requests</h3>
              <Link
                to="/admin/certificates/requests"
                className="text-sm text-primary hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {pendingRequests.slice(0, 5).map((request) => (
                <Link
                  key={request.id}
                  to="/admin/certificates/request/$requestId"
                  params={{ requestId: request.id }}
                  className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-foreground">{request.student_name}</p>
                      <p className="text-sm text-muted-foreground">{request.certificate_type_display}</p>
                    </div>
                  </div>
                  <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                    Pending
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
