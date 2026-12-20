/**
 * Staff Attendance Page
 * Mark and view attendance for assigned classes
 * Supports both Photo Grid view (BMAD spec) and Table view
 */

import { intlLocale, schoolTodayIso } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { toast } from 'sonner'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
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
  LayoutGrid,
  List,
  UserCheck,
  UserX,
} from 'lucide-react'
import { useClassAttendance, useAttendanceSessions } from '../../hooks/useAttendance'
import { academicsService, type Section } from '../../services/api/academicsApi'
import type { AttendanceStatus } from '../../types/attendance.types'
import { cn } from '../../lib/utils'
import { useAttendanceMode } from '../../hooks/useAttendanceSettings'
import { PeriodAttendancePanel } from '../../components/attendance/PeriodAttendancePanel'
import { OnLeaveChip } from '../../components/studentLeave/OnLeaveChip'

export const Route = createFileRoute('/staff/attendance')({
  component: StaffAttendancePage,
})

/** Picks the marking flow from the school's attendance mode (daily is the default). */
function StaffAttendancePage() {
  const { mode, isLoading } = useAttendanceMode()
  if (isLoading) {
    return (
      <StaffLayout>
        <div role="status" className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </StaffLayout>
    )
  }
  if (mode === 'period') {
    return (
      <StaffLayout>
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
          <PeriodAttendancePanel />
        </div>
      </StaffLayout>
    )
  }
  return <StaffAttendance />
}

type ViewMode = 'grid' | 'table'

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function StaffAttendance() {
  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(true)
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState(schoolTodayIso())
  const [selectedSessionId, setSelectedSessionId] = useState<string>('')
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')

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

  const filteredStudents = useMemo(() =>
    students.filter(
      (student) =>
        student.student_name.toLowerCase().includes(search.toLowerCase()) ||
        student.roll_number?.toLowerCase().includes(search.toLowerCase())
    ),
    [students, search]
  )

  const handleSave = async () => {
    console.log('handleSave called, isDirty:', isDirty, 'students:', students.length)
    try {
      await save()
      toast.success('Attendance saved successfully!')
    } catch (error) {
      console.error('Save error:', error)
      toast.error('Failed to save attendance. Please try again.')
    }
  }

  const stats = useMemo(() => ({
    total: students.length,
    present: students.filter((s) => s.status === 'present').length,
    absent: students.filter((s) => s.status === 'absent').length,
    late: students.filter((s) => s.status === 'late').length,
    excused: students.filter((s) => s.status === 'excused').length,
    notMarked: students.filter((s) => s.status === null).length,
  }), [students])

  const changeDate = (days: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + days)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  const loading = sectionsLoading || sessionsLoading || attendanceLoading

  // Check if we should disable save - require at least one student marked and session selected if sessions exist
  const hasMarkedStudents = stats.total > stats.notMarked
  const canSave = !saving && !sessionsLoading && isDirty && hasMarkedStudents &&
    (!sessions.length || selectedSessionId !== '')

  // Get selected section name for display
  const selectedSection = sections.find(s => s.id === selectedSectionId)

  // Handle photo grid tap - toggle present/absent
  const handlePhotoTap = useCallback((studentId: string, currentStatus: AttendanceStatus | null) => {
    // Toggle: null -> present, present -> absent, absent -> present
    const newStatus: AttendanceStatus =
      currentStatus === null ? 'present' :
      currentStatus === 'present' ? 'absent' : 'present'
    updateStudentStatus(studentId, newStatus)

    // Haptic feedback
    if (navigator.vibrate) {
      navigator.vibrate(10)
    }
  }, [updateStudentStatus])

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
            <p className="text-muted-foreground mt-1">
              Tap photos to mark • Long-press for leave
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center bg-muted rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                )}
                title="Photo Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'table' ? 'bg-white shadow-sm' : 'hover:bg-white/50'
                )}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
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
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Section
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
            {viewMode === 'table' && (
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Search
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
            )}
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
            {/* Live Counter & Actions - BMAD Spec */}
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                {/* Class info */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-foreground">
                      {selectedSection?.full_name || 'Select Section'}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {new Date(selectedDate).toLocaleDateString(intlLocale(), {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'short'
                      })}
                    </p>
                  </div>
                </div>

                {/* Live Counter */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-green-600">
                      <UserCheck className="w-5 h-5" />
                      <span className="text-xl font-bold">{stats.present}</span>
                    </div>
                    <span className="text-muted-foreground text-lg">/</span>
                    <span className="text-lg text-muted-foreground">{stats.total}</span>
                  </div>
                  {stats.absent > 0 && (
                    <div className="flex items-center gap-1 text-red-600">
                      <UserX className="w-4 h-4" />
                      <span className="font-semibold">{stats.absent}</span>
                    </div>
                  )}
                  {stats.late > 0 && (
                    <div className="flex items-center gap-1 text-amber-600">
                      <Clock className="w-4 h-4" />
                      <span className="font-semibold">{stats.late}</span>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <button
                  onClick={markAllPresent}
                  className="px-4 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors flex items-center gap-2 font-medium"
                >
                  <Check className="w-4 h-4" />
                  All Present
                </button>
              </div>
            </div>

            {/* Photo Grid View - BMAD Spec */}
            {viewMode === 'grid' && (
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
                  {filteredStudents.map((student) => {
                    const statusColor =
                      student.status === 'present' ? 'border-green-500 bg-green-50' :
                      student.status === 'absent' ? 'border-red-500 bg-red-50' :
                      student.status === 'late' ? 'border-amber-500 bg-amber-50' :
                      student.status === 'excused' ? 'border-blue-500 bg-blue-50' :
                      'border-gray-200 bg-gray-50'

                    const statusBgColor =
                      student.status === 'present' ? 'bg-green-500' :
                      student.status === 'absent' ? 'bg-red-500' :
                      student.status === 'late' ? 'bg-amber-500' :
                      student.status === 'excused' ? 'bg-blue-500' :
                      'bg-gray-400'

                    return (
                      <div
                        key={student.student_id}
                        onClick={() => handlePhotoTap(student.student_id, student.status)}
                        className={cn(
                          'relative aspect-square rounded-lg border-2 overflow-hidden cursor-pointer transition-all duration-150',
                          statusColor,
                          'hover:scale-105 active:scale-95'
                        )}
                        role="button"
                        aria-label={`${student.student_name} - ${student.status || 'not marked'}${student.on_leave ? ' - on approved leave' : ''}`}
                        aria-pressed={student.status === 'present'}
                      >
                        {/* Photo or Initials */}
                        {student.photo_url ? (
                          <img
                            src={student.photo_url}
                            alt={student.student_name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className={cn(
                            "w-full h-full flex items-center justify-center text-gray-600 font-medium text-sm",
                            student.gender === 'male' ? 'bg-blue-100' :
                            student.gender === 'female' ? 'bg-pink-100' : 'bg-gray-100'
                          )}>
                            {getInitials(student.student_name)}
                          </div>
                        )}

                        {/* Status indicator */}
                        <div
                          className={cn(
                            'absolute bottom-0 left-0 right-0 py-0.5 px-1 text-center text-xs font-medium flex items-center justify-center gap-0.5 text-white',
                            statusBgColor
                          )}
                        >
                          {student.status === 'present' && <Check className="w-3 h-3" />}
                          {student.status === 'absent' && <X className="w-3 h-3" />}
                          {student.status === 'late' && <Clock className="w-3 h-3" />}
                          {student.status === 'excused' && <ShieldCheck className="w-3 h-3" />}
                          {student.status === null && <span className="text-[10px]">TAP</span>}
                        </div>

                        {student.on_leave && <OnLeaveChip className="absolute top-0.5 left-0.5 max-w-[70%] truncate" />}

                        {/* Roll number badge */}
                        <div className="absolute top-0.5 right-0.5 bg-black/60 text-white text-[10px] px-1 rounded">
                          {student.roll_number || '-'}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Instructions */}
                <p className="text-xs text-muted-foreground text-center mt-4">
                  Tap photo to toggle present/absent
                </p>

                {filteredStudents.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-1">No students found</h3>
                    <p className="text-sm text-muted-foreground">
                      No students in this class
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Table View */}
            {viewMode === 'table' && (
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
                          <td className="px-4 py-3 text-sm text-foreground">
                            <div className="flex items-center gap-2">
                              {student.photo_url ? (
                                <img
                                  src={student.photo_url}
                                  alt=""
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                              ) : (
                                <div className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                                  student.gender === 'male' ? 'bg-blue-100 text-blue-700' :
                                  student.gender === 'female' ? 'bg-pink-100 text-pink-700' : 'bg-gray-100 text-gray-700'
                                )}>
                                  {getInitials(student.student_name)}
                                </div>
                              )}
                              {student.student_name}
                              {student.on_leave && <OnLeaveChip />}
                            </div>
                          </td>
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
            )}
          </>
        )}
      </div>
    </StaffLayout>
  )
}
