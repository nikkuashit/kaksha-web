import { formatMoney } from '@/lib/format'
/**
 * Parent Children Page
 * View all children and their details (live data from the parent-dashboard API)
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import {
  useMyChildren,
  useChildDashboard,
  useChildAcademics,
} from '../../hooks/useParentDashboard'
import type { ChildInfo } from '../../types/parentDashboard.types'
import {
  GraduationCap,
  ClipboardCheck,
  FileSpreadsheet,
  CreditCard,
  Loader2,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/parent/children')({
  component: ParentChildren,
})

function barColor(value: number) {
  if (value >= 90) {return 'bg-emerald-500'}
  if (value >= 75) {return 'bg-blue-500'}
  if (value >= 60) {return 'bg-amber-500'}
  return 'bg-red-500'
}

function ChildDetailCard({ child }: { child: ChildInfo }) {
  const dashboard = useChildDashboard(child.id)
  const academics = useChildAcademics(child.id)

  const initials = child.name
    .split(' ')
    .map((n) => n[0])
    .join('')
  const attendance = dashboard.data?.attendance
  const subjects = academics.data?.subject_performance ?? []

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
            {child.photo_url ? (
              <img
                src={child.photo_url}
                alt={child.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold">{initials}</span>
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{child.name}</h2>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-blue-100 text-sm">
              <span className="flex items-center gap-1">
                <GraduationCap className="w-4 h-4" />
                {child.section ?? child.grade ?? 'Class not assigned'}
              </span>
              <span>Adm No: {child.admission_number}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              to="/parent/attendance"
              search={{ child: child.id }}
              className="px-4 py-2 bg-white/20 rounded-lg text-sm font-medium hover:bg-white/30 transition-colors"
            >
              Attendance
            </Link>
            <Link
              to="/parent/results"
              className="px-4 py-2 bg-white/20 rounded-lg text-sm font-medium hover:bg-white/30 transition-colors"
            >
              Results
            </Link>
          </div>
        </div>
      </div>

      <div className="p-6">
        {dashboard.isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : dashboard.isError ? (
          <div className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="w-4 h-4" />
            Could not load details for {child.name}.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <ClipboardCheck className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">
                  {attendance && attendance.total_days > 0
                    ? `${Math.round(attendance.current_month_percentage)}%`
                    : '—'}
                </p>
                <p className="text-xs text-muted-foreground">Attendance this month</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <FileSpreadsheet className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">
                  {dashboard.data?.academics.recent_results.length
                    ? `${Math.round(dashboard.data.academics.overall_average)}%`
                    : '—'}
                </p>
                <p className="text-xs text-muted-foreground">Average marks</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-4 text-center">
                <CreditCard className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">
                  {formatMoney(dashboard.data?.fees.pending_amount ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">Fees pending</p>
              </div>
            </div>

            <h3 className="text-sm font-medium text-muted-foreground mb-3">Subject Performance</h3>
            {subjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">No exam results published yet.</p>
            ) : (
              <div className="space-y-3">
                {subjects.map((subject) => (
                  <div key={subject.subject_id} className="flex items-center gap-4">
                    <div className="w-28 text-sm font-medium text-foreground">
                      {subject.subject_name}
                    </div>
                    <div className="flex-1">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor(subject.average)}`}
                          style={{ width: `${Math.min(subject.average, 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="w-12 text-right text-sm font-medium text-foreground">
                      {Math.round(subject.average)}%
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function ParentChildren() {
  const { data, isLoading, isError } = useMyChildren()
  const children = data?.children ?? []

  return (
    <ParentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Children</h1>
          <p className="text-muted-foreground mt-1">
            View detailed information about your children
          </p>
        </div>

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        )}

        {isError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
            Failed to load your children. Please try again.
          </div>
        )}

        {!isLoading && !isError && children.length === 0 && (
          <div className="bg-muted/50 border border-border rounded-lg p-12 text-center text-muted-foreground">
            No children found. Please contact the school administrator.
          </div>
        )}

        <div className="space-y-6">
          {children.map((child) => (
            <ChildDetailCard key={child.id} child={child} />
          ))}
        </div>
      </div>
    </ParentLayout>
  )
}
