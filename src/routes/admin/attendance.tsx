/**
 * Admin Attendance Management Page
 * Mark attendance, view reports, and configure settings
 */

import { intlLocale, schoolTodayIso } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { AttendanceSheet } from '../../components/admin/attendance'
import { StatsCard, StatsGrid } from '../../components/shared'
import {
  Calendar,
  Users,
  UserCheck,
  UserX,
  Clock,
  AlertCircle,
  RefreshCw,
  BarChart3,
  Settings,
  FileDown,
  Loader2,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { academicsService, type Section, type AcademicYear } from '../../services/api/academicsApi'
import { attendanceService } from '../../services/api/attendanceApi'
import {
  useAttendanceSessions,
  useClassAttendance,
  useAttendanceAnalytics,
  useAttendanceSettings,
} from '../../hooks/useAttendance'
import { useAttendanceMode } from '../../hooks/useAttendanceSettings'
import { PeriodAttendancePanel } from '../../components/attendance/PeriodAttendancePanel'
import type { AttendanceRecordCreate, AttendanceSession } from '../../types/attendance.types'

// Tabs
type TabId = 'daily' | 'reports' | 'settings'

interface Tab {
  id: TabId
  label: string
  icon: React.ElementType
}

const TABS: Tab[] = [
  { id: 'daily', label: 'Daily Attendance', icon: Calendar },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]

// Search params type
interface AttendanceSearchParams {
  tab?: TabId
  date?: string
  class?: string
  session?: string
}

export const Route = createFileRoute('/admin/attendance')({
  component: AttendanceManager,
  validateSearch: (search: Record<string, unknown>): AttendanceSearchParams => {
    return {
      tab: (search.tab as TabId) || 'daily',
      date: typeof search.date === 'string' ? search.date : undefined,
      class: typeof search.class === 'string' ? search.class : undefined,
      session: typeof search.session === 'string' ? search.session : undefined,
    }
  },
})

function AttendanceManager() {
  const searchParams = Route.useSearch()
  const { mode: attendanceMode } = useAttendanceMode()
  const [activeTab, setActiveTab] = useState<TabId>(searchParams.tab || 'daily')

  // State
  const [sections, setSections] = useState<Section[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | null>(null)
  const [isLoadingRefs, setIsLoadingRefs] = useState(true)

  // Filters
  const [selectedDate, setSelectedDate] = useState(
    searchParams.date || schoolTodayIso()
  )
  const [selectedClass, setSelectedClass] = useState(searchParams.class || '')
  const [selectedSession, setSelectedSession] = useState(searchParams.session || '')

  // Hooks
  const { sessions, loading: loadingSessions } = useAttendanceSessions()
  const { settings, loading: loadingSettings, updateSettings } = useAttendanceSettings()
  const {
    students,
    loading: loadingAttendance,
    error: attendanceError,
    refresh: refreshAttendance,
    save,
    saving,
  } = useClassAttendance({
    classId: selectedClass,
    date: selectedDate,
    sessionId: selectedSession || undefined,
  })
  const {
    daily,
    weekly,
    monthly,
    lowAttendance,
    loading: loadingAnalytics,
    fetchDaily,
    fetchWeekly,
    fetchMonthly,
    fetchLowAttendance,
  } = useAttendanceAnalytics()

  // Fetch reference data
  const fetchReferenceData = useCallback(async () => {
    setIsLoadingRefs(true)
    try {
      const yearsRes = await academicsService.getAcademicYears({ is_active: true })
      setAcademicYears(yearsRes.results || [])

      // Get current academic year
      let currentYear: AcademicYear | null = null
      try {
        currentYear = await academicsService.getCurrentAcademicYear()
        setCurrentAcademicYear(currentYear)
      } catch {
        const activeYear = (yearsRes.results || []).find((y: AcademicYear) => y.is_current)
        if (activeYear) {
          currentYear = activeYear
          setCurrentAcademicYear(activeYear)
        }
      }

      // Fetch sections for the current academic year
      if (currentYear) {
        const sectionsRes = await academicsService.getSections({
          academic_year: currentYear.id.toString(),
          is_active: true,
          ordering: 'full_name',
        })
        setSections(sectionsRes.results || [])
      }
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
      toast.error('Failed to load reference data')
    } finally {
      setIsLoadingRefs(false)
    }
  }, [])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  // Fetch analytics when switching to reports tab
  useEffect(() => {
    if (activeTab === 'reports') {
      fetchDaily(selectedDate, selectedClass || undefined)
      fetchWeekly(selectedDate, selectedClass || undefined)
      fetchMonthly(undefined, undefined, selectedClass || undefined)
      fetchLowAttendance({ class_id: selectedClass || undefined })
    }
  }, [activeTab, selectedDate, selectedClass, fetchDaily, fetchWeekly, fetchMonthly, fetchLowAttendance])

  // Handle save attendance
  const handleSaveAttendance = async (records: AttendanceRecordCreate[]) => {
    if (!selectedClass) {
      toast.error('Please select a class')
      return
    }

    try {
      // selectedClass is a Section id; the bulk-create API requires `section_id`.
      await attendanceService.bulkCreate({
        section_id: selectedClass,
        date: selectedDate,
        session_id: selectedSession || undefined,
        attendance_records: records,
      })
    } catch (err) {
      console.error('Failed to save attendance:', err)
      throw err
    }
  }

  // Handle mark all present
  const handleMarkAllPresent = async () => {
    if (!selectedClass) {
      toast.error('Please select a class')
      return
    }

    try {
      await attendanceService.markAllPresent({
        class_id: selectedClass,
        date: selectedDate,
        session_id: selectedSession || undefined,
      })
    } catch (err) {
      console.error('Failed to mark all present:', err)
      throw err
    }
  }

  // Handle export
  const handleExport = async () => {
    try {
      const blob = await attendanceService.exportCSV({
        class_id: selectedClass || undefined,
        date_from: selectedDate,
        date_to: selectedDate,
      })
      attendanceService.downloadCSV(blob, `attendance_${selectedDate}.csv`)
      toast.success('Attendance exported successfully')
    } catch (err) {
      console.error('Failed to export:', err)
      toast.error('Failed to export attendance')
    }
  }

  // Handle settings update
  const handleUpdateSettings = async (field: string, value: number | boolean) => {
    try {
      await updateSettings({ [field]: value })
      toast.success('Settings updated successfully')
    } catch (err) {
      console.error('Failed to update settings:', err)
      toast.error('Failed to update settings')
    }
  }

  // Get selected class name
  const selectedClassName = sections.find((s) => s.id === selectedClass)?.full_name
  const selectedSessionName = sessions.find((s: AttendanceSession) => s.id === selectedSession)?.name

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Attendance</h1>
            <p className="text-muted-foreground">
              Mark daily attendance, view reports, and configure settings
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <FileDown className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl border border-border">
          <div className="flex border-b border-border">
            {TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                    activeTab === tab.id
                      ? 'text-primary border-primary'
                      : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="p-6">
            {/* Daily Attendance Tab */}
            {activeTab === 'daily' && attendanceMode === 'period' && <PeriodAttendancePanel isAdmin />}
            {activeTab === 'daily' && attendanceMode !== 'period' && (
              <div className="space-y-6">
                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  {/* Date */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      max={schoolTodayIso()}
                      className="w-full px-3.5 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  {/* Class */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Class <span className="text-destructive">*</span>
                    </label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      disabled={isLoadingRefs}
                      className="w-full px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-muted disabled:cursor-not-allowed"
                    >
                      <option value="">Select class</option>
                      {sections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Session */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Session (Optional)
                    </label>
                    <select
                      value={selectedSession}
                      onChange={(e) => setSelectedSession(e.target.value)}
                      disabled={loadingSessions}
                      className="w-full px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-muted disabled:cursor-not-allowed"
                    >
                      <option value="">All sessions</option>
                      {sessions.map((session: AttendanceSession) => (
                        <option key={session.id} value={session.id}>
                          {session.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Stats */}
                  <div className="flex items-end">
                    <div className="flex items-center gap-4 text-sm">
                      {selectedClass && students.length > 0 && (
                        <>
                          <span className="text-muted-foreground">
                            <Users className="w-4 h-4 inline mr-1" />
                            {students.length} students
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Attendance Sheet */}
                {selectedClass ? (
                  <AttendanceSheet
                    students={students}
                    isLoading={loadingAttendance}
                    isError={!!attendanceError && students.length === 0}
                    onRetry={refreshAttendance}
                    onSave={handleSaveAttendance}
                    onMarkAllPresent={handleMarkAllPresent}
                    className={selectedClassName}
                    sessionName={selectedSessionName}
                    date={selectedDate}
                  />
                ) : (
                  <div className="bg-muted/30 rounded-xl border border-border p-8 text-center">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      Select a Class
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Choose a class from the dropdown above to mark attendance
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className="space-y-6">
                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Class Filter
                    </label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="">All Classes</option>
                      {sections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        fetchDaily(selectedDate, selectedClass || undefined)
                        fetchWeekly(selectedDate, selectedClass || undefined)
                        fetchMonthly(undefined, undefined, selectedClass || undefined)
                        fetchLowAttendance({ class_id: selectedClass || undefined })
                      }}
                      disabled={loadingAnalytics}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {loadingAnalytics ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Stats Grid */}
                <StatsGrid columns={4}>
                  <StatsCard
                    icon={Users}
                    iconBgColor="bg-primary/10"
                    iconColor="text-primary"
                    value={daily?.total_students ?? '-'}
                    label="Total Students"
                  />
                  <StatsCard
                    icon={UserCheck}
                    iconBgColor="bg-green-100"
                    iconColor="text-green-600"
                    value={`${daily?.attendance_percentage?.toFixed(1) ?? '-'}%`}
                    label="Attendance Today"
                  />
                  <StatsCard
                    icon={TrendingUp}
                    iconBgColor="bg-blue-100"
                    iconColor="text-blue-600"
                    value={`${weekly?.average_attendance_percentage?.toFixed(1) ?? '-'}%`}
                    label="Weekly Average"
                  />
                  <StatsCard
                    icon={TrendingDown}
                    iconBgColor="bg-amber-100"
                    iconColor="text-amber-600"
                    value={lowAttendance?.count ?? '-'}
                    label="Low Attendance"
                  />
                </StatsGrid>

                {/* Daily Breakdown */}
                {daily && (
                  <div className="bg-white rounded-xl border border-border p-6">
                    <h3 className="text-lg font-medium text-foreground mb-4">
                      Today&apos;s Attendance ({new Date(selectedDate).toLocaleDateString(intlLocale())})
                    </h3>
                    <div className="grid grid-cols-4 gap-4">
                      <div className="p-4 bg-green-50 rounded-lg text-center">
                        <UserCheck className="w-8 h-8 text-green-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-green-600">
                          {daily.status_distribution?.present ?? 0}
                        </div>
                        <div className="text-sm text-green-700">Present</div>
                      </div>
                      <div className="p-4 bg-red-50 rounded-lg text-center">
                        <UserX className="w-8 h-8 text-red-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-red-600">
                          {daily.status_distribution?.absent ?? 0}
                        </div>
                        <div className="text-sm text-red-700">Absent</div>
                      </div>
                      <div className="p-4 bg-amber-50 rounded-lg text-center">
                        <Clock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-amber-600">
                          {daily.status_distribution?.late ?? 0}
                        </div>
                        <div className="text-sm text-amber-700">Late</div>
                      </div>
                      <div className="p-4 bg-blue-50 rounded-lg text-center">
                        <AlertCircle className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-blue-600">
                          {daily.status_distribution?.excused ?? 0}
                        </div>
                        <div className="text-sm text-blue-700">Excused</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Weekly Breakdown */}
                {weekly && weekly.daily_breakdown && weekly.daily_breakdown.length > 0 && (
                  <div className="bg-white rounded-xl border border-border p-6">
                    <h3 className="text-lg font-medium text-foreground mb-4">Weekly Trend</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="px-4 py-2 text-left text-sm font-medium text-foreground">
                              Day
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Date
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Present
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Absent
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Late
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              %
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {weekly.daily_breakdown.map((day) => (
                            <tr key={day.date} className="hover:bg-muted/30">
                              <td className="px-4 py-3 text-sm font-medium text-foreground">
                                {day.day}
                              </td>
                              <td className="px-4 py-3 text-sm text-center text-muted-foreground">
                                {new Date(day.date).toLocaleDateString(intlLocale())}
                              </td>
                              <td className="px-4 py-3 text-sm text-center text-green-600">
                                {day.present}
                              </td>
                              <td className="px-4 py-3 text-sm text-center text-red-600">
                                {day.absent}
                              </td>
                              <td className="px-4 py-3 text-sm text-center text-amber-600">
                                {day.late}
                              </td>
                              <td className="px-4 py-3 text-sm text-center">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    day.percentage >= 90
                                      ? 'bg-green-100 text-green-700'
                                      : day.percentage >= 75
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {day.percentage.toFixed(1)}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Low Attendance Students */}
                {lowAttendance && lowAttendance.students && lowAttendance.students.length > 0 && (
                  <div className="bg-white rounded-xl border border-border p-6">
                    <h3 className="text-lg font-medium text-foreground mb-4">
                      Students Below {lowAttendance.threshold}% Attendance
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted/30">
                          <tr>
                            <th className="px-4 py-2 text-left text-sm font-medium text-foreground">
                              Student
                            </th>
                            <th className="px-4 py-2 text-left text-sm font-medium text-foreground">
                              Class
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Attendance
                            </th>
                            <th className="px-4 py-2 text-center text-sm font-medium text-foreground">
                              Absent Days
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {lowAttendance.students.map((student) => (
                            <tr key={student.student_id} className="hover:bg-muted/30">
                              <td className="px-4 py-3">
                                <div className="font-medium text-foreground">
                                  {student.student_name}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Roll: {student.roll_number}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground">
                                {student.class_name}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                  {student.attendance_percentage.toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center text-sm text-red-600 font-medium">
                                {student.absent_days}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                {loadingSettings ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : settings ? (
                  <div className="max-w-2xl space-y-6">
                    {/* Low Attendance Threshold */}
                    <div className="bg-white rounded-xl border border-border p-6">
                      <h3 className="text-lg font-medium text-foreground mb-4">
                        Attendance Thresholds
                      </h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-1.5">
                            Low Attendance Threshold (%)
                          </label>
                          <input
                            type="number"
                            value={settings.low_attendance_threshold}
                            onChange={(e) =>
                              handleUpdateSettings(
                                'low_attendance_threshold',
                                parseInt(e.target.value, 10)
                              )
                            }
                            min={0}
                            max={100}
                            className="w-full max-w-xs px-3.5 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                          />
                          <p className="mt-1 text-sm text-muted-foreground">
                            Students below this percentage will be flagged as low attendance
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Backdated Entry */}
                    <div className="bg-white rounded-xl border border-border p-6">
                      <h3 className="text-lg font-medium text-foreground mb-4">
                        Backdated Entry
                      </h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium text-foreground">
                              Allow Backdated Entry
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Allow teachers to mark attendance for past dates
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              handleUpdateSettings(
                                'allow_backdated_entry',
                                !settings.allow_backdated_entry
                              )
                            }
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              settings.allow_backdated_entry ? 'bg-primary' : 'bg-muted'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                settings.allow_backdated_entry
                                  ? 'translate-x-6'
                                  : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>

                        {settings.allow_backdated_entry && (
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-1.5">
                              Maximum Backdated Days
                            </label>
                            <input
                              type="number"
                              value={settings.max_backdated_days}
                              onChange={(e) =>
                                handleUpdateSettings(
                                  'max_backdated_days',
                                  parseInt(e.target.value, 10)
                                )
                              }
                              min={1}
                              max={30}
                              className="w-full max-w-xs px-3.5 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                            <p className="mt-1 text-sm text-muted-foreground">
                              Maximum number of days in the past for which attendance can be marked
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Notifications */}
                    <div className="bg-white rounded-xl border border-border p-6">
                      <h3 className="text-lg font-medium text-foreground mb-4">Notifications</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium text-foreground">
                              Notify Parents on Absent
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Send notification to parents when student is marked absent
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              handleUpdateSettings(
                                'notify_parents_on_absent',
                                !settings.notify_parents_on_absent
                              )
                            }
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              settings.notify_parents_on_absent ? 'bg-primary' : 'bg-muted'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                settings.notify_parents_on_absent
                                  ? 'translate-x-6'
                                  : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Attendance Sessions */}
                    <div className="bg-white rounded-xl border border-border p-6">
                      <h3 className="text-lg font-medium text-foreground mb-4">
                        Attendance Sessions
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Configure different attendance sessions (e.g., Morning, Afternoon)
                      </p>
                      {loadingSessions ? (
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      ) : (
                        <div className="space-y-2">
                          {sessions.map((session: AttendanceSession) => (
                            <div
                              key={session.id}
                              className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                            >
                              <div>
                                <div className="font-medium text-foreground">{session.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {session.start_time && session.end_time
                                    ? `${session.start_time} - ${session.end_time}`
                                    : 'No time set'}
                                </div>
                              </div>
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  session.is_active
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {session.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          ))}
                          {sessions.length === 0 && (
                            <p className="text-sm text-muted-foreground py-4 text-center">
                              No attendance sessions configured
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Settings className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      No Settings Found
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Attendance settings have not been configured yet
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
