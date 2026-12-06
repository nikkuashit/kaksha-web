/**
 * Student Dashboard Page
 * Real data from GET /academics/student-portal/home/ (no sample data).
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { PortalSkeleton, PortalError } from '../../components/student/PortalStates'
import { formatDate } from '../../lib/studentPortalFormat'
import { useStudentHome } from '../../hooks/useStudentPortal'
import { useAuth } from '../../contexts/AuthContext'
import { ClipboardCheck, Calendar, Bell, ChevronRight, Clock, AlertCircle, BookOpen, FileSpreadsheet } from 'lucide-react'

export const Route = createFileRoute('/student/')({
  component: StudentDashboard,
})

const STATUS_STYLE: Record<string, string> = {
  present: 'bg-emerald-100 text-emerald-700',
  late: 'bg-amber-100 text-amber-700',
  absent: 'bg-red-100 text-red-700',
  excused: 'bg-blue-100 text-blue-700',
}

export function StudentDashboard() {
  const { user } = useAuth()
  const { data, isLoading, isError, refetch } = useStudentHome()

  if (isLoading) {
    return (
      <StudentLayout>
        <PortalSkeleton />
      </StudentLayout>
    )
  }
  if (isError || !data) {
    return (
      <StudentLayout>
        <PortalError what="your dashboard" onRetry={() => refetch()} />
      </StudentLayout>
    )
  }

  const att = data.attendance.this_month
  const cls = [data.student.section_name || data.student.grade_name, data.student.section_letter && `Section ${data.student.section_letter}`]
    .filter(Boolean)
    .join(' | ')

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">Welcome back, {user?.first_name || data.student.name.split(' ')[0] || 'Student'}!</h1>
          <p className="text-emerald-100">
            {cls || 'No class assigned yet'}
            {data.student.roll_number ? ` | Roll No: ${data.student.roll_number}` : ''}
          </p>
          <p className="text-emerald-100 text-sm mt-1">{data.weekday}, {formatDate(data.today)}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="p-2 bg-emerald-100 rounded-lg w-fit mb-3"><ClipboardCheck className="w-5 h-5 text-emerald-600" /></div>
            <p className="text-2xl font-bold text-foreground">{att.percentage === null ? '--' : `${att.percentage}%`}</p>
            <p className="text-sm text-muted-foreground">Attendance in {data.attendance.month}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {att.total_days === 0
                ? 'No attendance recorded yet'
                : `${att.present} present, ${att.absent} absent, ${att.late} late`}
            </p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="p-2 bg-amber-100 rounded-lg w-fit mb-3"><BookOpen className="w-5 h-5 text-amber-600" /></div>
            <p className="text-2xl font-bold text-foreground">{data.homework.pending_count}</p>
            <p className="text-sm text-muted-foreground">Pending assignments</p>
            {data.homework.overdue_count > 0 && (
              <p className="text-xs text-red-600 mt-1">{data.homework.overdue_count} overdue</p>
            )}
            <Link to="/student/assignments" className="text-xs text-blue-600 hover:underline mt-1 inline-block">View all</Link>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="p-2 bg-blue-100 rounded-lg w-fit mb-3"><FileSpreadsheet className="w-5 h-5 text-blue-600" /></div>
            <p className="text-2xl font-bold text-foreground">{data.latest_results.length}</p>
            <p className="text-sm text-muted-foreground">Recent published results</p>
            <Link to="/student/grades" className="text-xs text-blue-600 hover:underline mt-1 inline-block">View grades</Link>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="p-2 bg-purple-100 rounded-lg w-fit mb-3"><Calendar className="w-5 h-5 text-purple-600" /></div>
            {data.next_exam ? (
              <>
                <p className="text-2xl font-bold text-foreground">{data.next_exam.days_until === 0 ? 'Today' : `${data.next_exam.days_until} days`}</p>
                <p className="text-sm text-muted-foreground">Next exam: {data.next_exam.subject}</p>
                <p className="text-xs text-muted-foreground mt-1">{data.next_exam.name}, {formatDate(data.next_exam.exam_date)}</p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold text-foreground">--</p>
                <p className="text-sm text-muted-foreground">No exam scheduled</p>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-semibold text-foreground">Today&apos;s Schedule</h2>
              </div>
              <Link to="/student/timetable" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                Full Timetable <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="p-5 space-y-3">
              {data.timetable_today.length === 0 && (
                <p className="text-sm text-muted-foreground">No classes scheduled for today.</p>
              )}
              {data.timetable_today.map((p, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                  <div className="w-24 text-xs font-medium text-muted-foreground">{p.start_time} - {p.end_time}</div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{p.subject || p.period}</p>
                    <p className="text-xs text-muted-foreground">
                      {[p.teacher, p.room].filter(Boolean).join(' - ') || p.period}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-semibold text-foreground">Announcements</h2>
            </div>
            <div className="p-5 space-y-3">
              {data.announcements.length === 0 && <p className="text-sm text-muted-foreground">No announcements right now.</p>}
              {data.announcements.map((a) => {
                const urgent = a.priority === 'urgent' || a.priority === 'high'
                return (
                  <div key={`${a.kind}-${a.id}`} className={`p-3 rounded-lg ${urgent ? 'bg-red-50 border border-red-200' : 'bg-muted/50'}`}>
                    <div className="flex items-start gap-2">
                      {urgent && <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />}
                      <div>
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{a.summary}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Recent Grades</h2>
              <Link to="/student/grades" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="p-5 space-y-3">
              {data.latest_results.length === 0 && <p className="text-sm text-muted-foreground">No results have been published yet.</p>}
              {data.latest_results.map((r) => (
                <div key={r.exam_id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-foreground">{r.subject}</p>
                    <p className="text-xs text-muted-foreground">{r.exam_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-600">{r.marks_obtained}/{r.max_marks}</p>
                    {r.grade && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Grade {r.grade}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Next Due</h2>
              <Link to="/student/assignments" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="p-5 space-y-3">
              {data.homework.next_due.length === 0 && <p className="text-sm text-muted-foreground">Nothing due. You are all caught up.</p>}
              {data.homework.next_due.map((h) => (
                <div key={h.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-foreground">{h.title}</p>
                    <p className="text-xs text-muted-foreground">{h.subject}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Due</p>
                    <p className="text-sm font-medium text-foreground">{formatDate(h.due_date)}</p>
                  </div>
                </div>
              ))}
            </div>
            {data.attendance.last_5_days.length > 0 && (
              <div className="px-5 pb-5">
                <p className="text-xs font-medium text-muted-foreground mb-2">Last {data.attendance.last_5_days.length} days</p>
                <div className="flex flex-wrap gap-2">
                  {data.attendance.last_5_days.map((d) => (
                    <span key={d.date} className={`text-xs px-2 py-1 rounded-full capitalize ${STATUS_STYLE[d.status] ?? 'bg-muted'}`}>
                      {formatDate(d.date)}: {d.status}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
