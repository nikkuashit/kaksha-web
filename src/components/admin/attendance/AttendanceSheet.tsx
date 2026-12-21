/**
 * AttendanceSheet Component
 * Grid for marking daily student attendance
 */

import { intlLocale } from '@/lib/locale'
import { useState, useEffect } from 'react'
import { Check, X, Clock, AlertCircle, Loader2, Save, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/loading-skeleton'
import type { AttendanceStatus, ClassAttendanceStudent, AttendanceRecordCreate } from '../../../types/attendance.types'

interface AttendanceSheetProps {
  students: ClassAttendanceStudent[]
  isLoading: boolean
  /** Loading the class list failed (not an empty class) */
  isError?: boolean
  onRetry?: () => void
  onSave: (records: AttendanceRecordCreate[]) => Promise<void>
  onMarkAllPresent: () => Promise<void>
  className?: string
  sessionName?: string
  date: string
}

const STATUS_CONFIG: Record<AttendanceStatus, {
  icon: React.ElementType
  label: string
  bgColor: string
  textColor: string
  hoverBg: string
}> = {
  present: {
    icon: Check,
    label: 'Present',
    bgColor: 'bg-green-100',
    textColor: 'text-green-700',
    hoverBg: 'hover:bg-green-200',
  },
  absent: {
    icon: X,
    label: 'Absent',
    bgColor: 'bg-red-100',
    textColor: 'text-red-700',
    hoverBg: 'hover:bg-red-200',
  },
  late: {
    icon: Clock,
    label: 'Late',
    bgColor: 'bg-amber-100',
    textColor: 'text-amber-700',
    hoverBg: 'hover:bg-amber-200',
  },
  excused: {
    icon: AlertCircle,
    label: 'Excused',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-700',
    hoverBg: 'hover:bg-blue-200',
  },
}

export function AttendanceSheet({
  students,
  isLoading,
  isError,
  onRetry,
  onSave,
  onMarkAllPresent,
  className,
  sessionName,
  date,
}: AttendanceSheetProps) {
  const [attendanceData, setAttendanceData] = useState<Map<string, { status: AttendanceStatus; remarks: string }>>(
    new Map()
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // Initialize attendance data from students
  useEffect(() => {
    const initialData = new Map<string, { status: AttendanceStatus; remarks: string }>()
    students.forEach((student) => {
      initialData.set(student.student_id, {
        status: student.status || 'present',
        remarks: student.remarks || '',
      })
    })
    setAttendanceData(initialData)
    setHasChanges(false)
  }, [students])

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || { status: 'present', remarks: '' }
      newData.set(studentId, { ...existing, status })
      return newData
    })
    setHasChanges(true)
  }

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setAttendanceData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || { status: 'present', remarks: '' }
      newData.set(studentId, { ...existing, remarks })
      return newData
    })
    setHasChanges(true)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const records: AttendanceRecordCreate[] = Array.from(attendanceData.entries()).map(
        ([studentId, data]) => ({
          student_id: studentId,
          status: data.status,
          remarks: data.remarks,
        })
      )
      await onSave(records)
      setHasChanges(false)
      toast.success('Attendance saved successfully')
    } catch (error) {
      console.error('Failed to save attendance:', error)
      toast.error('Failed to save attendance')
    } finally {
      setIsSaving(false)
    }
  }

  const handleMarkAllPresent = async () => {
    setIsMarkingAll(true)
    try {
      await onMarkAllPresent()
      // Update local state to reflect all present
      setAttendanceData((prev) => {
        const newData = new Map(prev)
        students.forEach((student) => {
          const existing = newData.get(student.student_id)
          newData.set(student.student_id, {
            status: 'present',
            remarks: existing?.remarks || '',
          })
        })
        return newData
      })
      toast.success('All students marked as present')
    } catch (error) {
      console.error('Failed to mark all present:', error)
      toast.error('Failed to mark all present')
    } finally {
      setIsMarkingAll(false)
    }
  }

  // Calculate statistics
  const stats = {
    total: students.length,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  }
  attendanceData.forEach((data) => {
    stats[data.status]++
  })

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-border p-4">
        <TableSkeleton rows={8} columns={3} />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="bg-white rounded-xl border border-border">
        <ErrorState title="Could not load the attendance sheet" onRetry={onRetry} />
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border">
        <EmptyState
          icon={UserCheck}
          title="No students in this class yet"
          description="Admit students to this class, or pick a different class or session."
          action={
            <a
              href="/admin/admissions"
              className="inline-flex px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90"
            >
              Admit a student
            </a>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with info and actions */}
      <div className="bg-white rounded-xl border border-border p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-medium text-foreground">
              {className} {sessionName ? `- ${sessionName}` : ''}
            </h3>
            <p className="text-sm text-muted-foreground">
              {new Date(date).toLocaleDateString(intlLocale(), {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAllPresent}
              disabled={isMarkingAll || isSaving}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-green-700 bg-green-100 hover:bg-green-200 rounded-lg transition-colors disabled:opacity-50"
            >
              {isMarkingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserCheck className="w-4 h-4" />
              )}
              Mark All Present
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || !hasChanges}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Attendance
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-border">
          <div className="text-center">
            <div className="text-2xl font-bold text-foreground">{stats.total}</div>
            <div className="text-xs text-muted-foreground">Total</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.present}</div>
            <div className="text-xs text-muted-foreground">Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{stats.absent}</div>
            <div className="text-xs text-muted-foreground">Absent</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{stats.late}</div>
            <div className="text-xs text-muted-foreground">Late</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.excused}</div>
            <div className="text-xs text-muted-foreground">Excused</div>
          </div>
        </div>
      </div>

      {/* Attendance Grid */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/30 border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-foreground w-16">
                  #
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                  Student
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-foreground w-96">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student, index) => {
                const attendance = attendanceData.get(student.student_id)
                const currentStatus = attendance?.status || 'present'

                return (
                  <tr key={student.student_id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {student.roll_number || index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-foreground">{student.student_name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {(Object.entries(STATUS_CONFIG) as [AttendanceStatus, typeof STATUS_CONFIG[AttendanceStatus]][]).map(
                          ([status, config]) => {
                            const Icon = config.icon
                            const isSelected = currentStatus === status
                            return (
                              <button
                                key={status}
                                onClick={() => handleStatusChange(student.student_id, status)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                  isSelected
                                    ? `${config.bgColor} ${config.textColor} ring-2 ring-offset-1 ring-current`
                                    : `text-muted-foreground hover:${config.bgColor} hover:${config.textColor}`
                                }`}
                                title={config.label}
                              >
                                <Icon className="w-4 h-4" />
                                <span className="hidden sm:inline">{config.label}</span>
                              </button>
                            )
                          }
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={attendance?.remarks || ''}
                        onChange={(e) => handleRemarksChange(student.student_id, e.target.value)}
                        placeholder="Add remarks..."
                        className="w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Status Legend */}
      <div className="sm:hidden bg-white rounded-xl border border-border p-4">
        <h4 className="text-sm font-medium text-foreground mb-3">Status Legend</h4>
        <div className="grid grid-cols-2 gap-2">
          {(Object.entries(STATUS_CONFIG) as [AttendanceStatus, typeof STATUS_CONFIG[AttendanceStatus]][]).map(
            ([status, config]) => {
              const Icon = config.icon
              return (
                <div
                  key={status}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg ${config.bgColor}`}
                >
                  <Icon className={`w-4 h-4 ${config.textColor}`} />
                  <span className={`text-sm font-medium ${config.textColor}`}>
                    {config.label}
                  </span>
                </div>
              )
            }
          )}
        </div>
      </div>
    </div>
  )
}
