/**
 * Staff Attendance Page
 * Mark and view attendance for assigned classes
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  ClipboardCheck,
  Calendar,
  Search,
  Check,
  X,
  Clock,
  Save,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Users,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'
import { useClassAttendance, useAttendanceSessions } from '../../hooks/useAttendance'
import { academicsService, type Section } from '../../services/api/academicsApi'
import type { AttendanceStatus } from '../../types/attendance.types'

export const Route = createFileRoute('/staff/attendance')({
  component: StaffAttendance,
})

function StaffAttendance() {
  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(true)
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedSessionId, setSelectedSessionId] = useState<string>('')
  const [search, setSearch] = useState('')

  // Fetch sections on mount
  useEffect(() => {
    async function fetchSections() {
      try {
        setSectionsLoading(true)
        const response = await academicsService.getSections({ is_active: true })
        setSections(response.results)
        if (response.results.length > 0) {
          setSelectedSectionId(response.results[0].id)
        }
      } catch (err) {
        console.error('Failed to fetch sections:', err)
      } finally {
        setSectionsLoading(false)
      }
    }
    fetchSections()
  }, [])

  // Fetch attendance sessions
  const { sessions, loading: sessionsLoading } = useAttendanceSessions()

  // Set default session when sessions load
  useEffect(() => {
    if (sessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(sessions[0].id)
    }
  }, [sessions, selectedSessionId])

  // Fetch section attendance
  const {
    students,
    loading: attendanceLoading,
    error: attendanceError,
    updateStudentStatus,
    markAllPresent,
    save,
    saving,
    isDirty,
    refresh,
  } = useClassAttendance({
    classId: selectedSectionId,
    date: selectedDate,
    sessionId: selectedSessionId || undefined,
  })

  const filteredStudents = students.filter(
    (student) =>
      student.student_name.toLowerCase().includes(search.toLowerCase()) ||
      student.roll_number?.toLowerCase().includes(search.toLowerCase())
  )

  const handleSave = async () => {
    try {
      await save()
      toast.success('Attendance saved successfully!')
    } catch {
      toast.error('Failed to save attendance. Please try again.')
    }
  }

  const stats = {
    total: students.length,
    present: students.filter((s) => s.status === 'present').length,
    absent: students.filter((s) => s.status === 'absent').length,
    late: students.filter((s) => s.status === 'late').length,
    excused: students.filter((s) => s.status === 'excused').length,
    notMarked: students.filter((s) => s.status === null).length,
  }

  const changeDate = (days: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + days)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  const loading = sectionsLoading || sessionsLoading || attendanceLoading

  // Check if we should disable save - require session to be selected if sessions exist
  // Also wait for sessions to finish loading before allowing save
  const canSave = !saving && !sessionsLoading && isDirty && stats.notMarked === 0 &&
    (!sessions.length || selectedSessionId !== '')

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground mt-1">
              Mark and manage student attendance
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Select Section
              </label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                disabled={sectionsLoading}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Session
              </label>
              <select
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                disabled={sessionsLoading || !sessions || sessions.length === 0}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                {sessions && sessions.length > 0 ? (
                  sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name}
                    </option>
                  ))
                ) : (
                  <option value="">No sessions available</option>
                )}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Date
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => changeDate(-1)}
                  className="p-2.5 border border-input rounded-lg hover:bg-muted transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="relative flex-1">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                  />
                </div>
                <button
                  onClick={() => changeDate(1)}
                  className="p-2.5 border border-input rounded-lg hover:bg-muted transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Search Student
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Name or Roll No..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {attendanceError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span className="text-red-700">{attendanceError}</span>
            <button
              onClick={refresh}
              className="ml-auto text-sm font-medium text-red-600 hover:text-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        )}

        {/* Content */}
        {!loading && !attendanceError && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-white rounded-lg border border-border p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="text-2xl font-bold text-foreground">{stats.total}</span>
                </div>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
              <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-2xl font-bold text-emerald-600">{stats.present}</span>
                </div>
                <p className="text-sm text-emerald-600">Present</p>
              </div>
              <div className="bg-red-50 rounded-lg border border-red-200 p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <X className="w-4 h-4 text-red-600" />
                  <span className="text-2xl font-bold text-red-600">{stats.absent}</span>
                </div>
                <p className="text-sm text-red-600">Absent</p>
              </div>
              <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span className="text-2xl font-bold text-amber-600">{stats.late}</span>
                </div>
                <p className="text-sm text-amber-600">Late</p>
              </div>
              <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-2xl font-bold text-blue-600">{stats.excused}</span>
                </div>
                <p className="text-sm text-blue-600">Excused</p>
              </div>
              <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <ClipboardCheck className="w-4 h-4 text-gray-600" />
                  <span className="text-2xl font-bold text-gray-600">{stats.notMarked}</span>
                </div>
                <p className="text-sm text-gray-600">Not Marked</p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={markAllPresent}
                className="px-4 py-2 text-sm font-medium text-emerald-600 border border-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                Mark All Present
              </button>
            </div>

            {/* Students Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Roll No
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                        Student Name
                      </th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                        Status
                      </th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredStudents.map((student) => (
                      <tr key={student.student_id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-foreground">
                          {student.roll_number || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground">{student.student_name}</td>
                        <td className="px-4 py-3 text-center">
                          {student.status === 'present' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-700 rounded-full">
                              <Check className="w-3 h-3" />
                              Present
                            </span>
                          )}
                          {student.status === 'absent' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-red-100 text-red-700 rounded-full">
                              <X className="w-3 h-3" />
                              Absent
                            </span>
                          )}
                          {student.status === 'late' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
                              <Clock className="w-3 h-3" />
                              Late
                            </span>
                          )}
                          {student.status === 'excused' && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                              <ShieldCheck className="w-3 h-3" />
                              Excused
                            </span>
                          )}
                          {student.status === null && (
                            <span className="text-xs text-muted-foreground">Not marked</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => updateStudentStatus(student.student_id, 'present' as AttendanceStatus)}
                              className={`p-2 rounded-lg transition-colors ${
                                student.status === 'present'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
                              }`}
                              title="Present"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateStudentStatus(student.student_id, 'absent' as AttendanceStatus)}
                              className={`p-2 rounded-lg transition-colors ${
                                student.status === 'absent'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-red-100 text-red-600 hover:bg-red-200'
                              }`}
                              title="Absent"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateStudentStatus(student.student_id, 'late' as AttendanceStatus)}
                              className={`p-2 rounded-lg transition-colors ${
                                student.status === 'late'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                              }`}
                              title="Late"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateStudentStatus(student.student_id, 'excused' as AttendanceStatus)}
                              className={`p-2 rounded-lg transition-colors ${
                                student.status === 'excused'
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                              }`}
                              title="Excused"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredStudents.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">No students found</h3>
                  <p className="text-sm text-muted-foreground">
                    {search ? 'Try adjusting your search' : 'No students in this class'}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </StaffLayout>
  )
}
