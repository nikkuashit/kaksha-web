/**
 * Communications Dashboard
 * Overview and statistics for all communication channels
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { useCommunicationsStats } from '../../../hooks/useCommunications'
import {
  Megaphone,
  FileText,
  Mail,
  MessageSquare,
  Send,
  Smartphone,
  TrendingUp,
  Users,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/admin/communications/')({
  component: CommunicationsDashboard,
})

function CommunicationsDashboard() {
  const { data: stats, isLoading, error } = useCommunicationsStats()

  const quickLinks = [
    {
      to: '/admin/communications/announcements',
      icon: Megaphone,
      title: 'Announcements',
      description: 'Create and manage announcements',
      color: 'bg-blue-500',
      count: stats?.announcements.total || 0,
    },
    {
      to: '/admin/communications/circulars',
      icon: FileText,
      title: 'Circulars',
      description: 'Publish and track circulars',
      color: 'bg-green-500',
      count: stats?.circulars.total || 0,
    },
    {
      to: '/admin/communications/messages',
      icon: MessageSquare,
      title: 'Messages',
      description: 'Inbox and sent messages',
      color: 'bg-purple-500',
      count: stats?.messages.unread || 0,
    },
    {
      to: '/admin/communications/sms',
      icon: Smartphone,
      title: 'SMS',
      description: 'Send and track SMS',
      color: 'bg-orange-500',
      count: stats?.sms.total || 0,
    },
    {
      to: '/admin/communications/email',
      icon: Mail,
      title: 'Email',
      description: 'Send and track emails',
      color: 'bg-pink-500',
      count: stats?.email.total || 0,
    },
    {
      to: '/admin/communications/compose',
      icon: Send,
      title: 'Compose',
      description: 'Create new communication',
      color: 'bg-indigo-500',
      count: 0,
    },
  ]

  const statCards = [
    {
      label: 'Published Announcements',
      value: stats?.announcements.published || 0,
      icon: Megaphone,
      color: 'bg-blue-500',
      subtext: `${stats?.announcements.total || 0} total`,
    },
    {
      label: 'Circular Acknowledgments',
      value: stats?.circulars.acknowledgments || 0,
      icon: FileText,
      color: 'bg-yellow-500',
      subtext: `${stats?.circulars.published || 0} circulars published`,
    },
    {
      label: 'Unread Messages',
      value: stats?.messages.unread || 0,
      icon: MessageSquare,
      color: 'bg-purple-500',
      subtext: `${stats?.messages.total || 0} total messages`,
    },
    {
      label: 'SMS Delivered',
      value: stats?.sms.delivered || 0,
      icon: TrendingUp,
      color: 'bg-green-500',
      subtext: `${stats?.sms.sent || 0} sent`,
    },
  ]

  if (error) {
    return (
      <AdminLayout>
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <p className="text-sm text-destructive">Failed to load communications statistics</p>
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Communications</h1>
          <p className="text-muted-foreground">
            Manage announcements, circulars, messages, and notifications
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
                  <div
                    className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
                {isLoading ? (
                  <div className="space-y-2">
                    <div className="h-8 bg-muted rounded animate-pulse" />
                    <div className="h-4 bg-muted rounded w-2/3 animate-pulse" />
                  </div>
                ) : (
                  <>
                    <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
                    <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                    {stat.subtext && (
                      <p className="text-xs text-muted-foreground">{stat.subtext}</p>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>

        {/* Quick Links */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h3 className="text-xl font-bold text-foreground mb-4">Quick Access</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-start gap-4 p-4 rounded-lg border border-border hover:bg-gray-50 hover:border-primary/50 transition-all group"
                >
                  <div
                    className={`w-12 h-12 ${link.color} rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {link.title}
                      </h4>
                      {link.count > 0 && (
                        <span className="px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full">
                          {link.count}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{link.description}</p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Communication Breakdown */}
        {stats && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Announcements Breakdown */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-bold text-foreground mb-4">Announcements by Type</h3>
              <div className="space-y-3">
                {Object.entries(stats.announcements.by_type).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">
                      {type.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-medium text-foreground">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Circulars Breakdown */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-bold text-foreground mb-4">Circulars by Category</h3>
              <div className="space-y-3">
                {Object.entries(stats.circulars.by_category).map(([category, count]) => (
                  <div key={category} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">
                      {category.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-medium text-foreground">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Message Status */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-bold text-foreground mb-4">Announcements by Priority</h3>
              <div className="space-y-3">
                {Object.entries(stats.announcements.by_priority).map(([priority, count]) => (
                  <div key={priority} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground capitalize">
                      {priority.replace('_', ' ')}
                    </span>
                    <span className="text-sm font-medium text-foreground">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Communication Metrics */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-bold text-foreground mb-4">Communication Metrics</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">SMS Delivery Rate</span>
                  <span className="text-sm font-medium text-foreground">
                    {stats.sms.sent > 0
                      ? Math.round((stats.sms.delivered / stats.sms.sent) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Email Delivery Rate</span>
                  <span className="text-sm font-medium text-foreground">
                    {stats.email.sent > 0
                      ? Math.round((stats.email.delivered / stats.email.sent) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Failed SMS</span>
                  <span className="text-sm font-medium text-foreground">
                    {stats.sms.failed}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
