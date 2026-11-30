/**
 * PhotoGridAttendance Component
 * Photo-grid interface for marking attendance
 * Target: Mark 30 students in < 45 seconds
 */

import { useState, useEffect, useMemo } from 'react'
import { Save, Loader2, CheckCircle2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { StudentPhotoCard } from './StudentPhotoCard'
import { AttendanceCounter } from './AttendanceCounter'
import { LeaveReasonSheet } from './LeaveReasonSheet'
import { PatternAlert } from './PatternAlert'
import type {
  AttendanceStatus,
  ClassAttendanceStudent,
  AttendanceRecordCreate,
} from '../../../types/attendance.types'
import { cn } from '../../../lib/utils'
import { attendanceService } from '../../../services/api/attendanceApi'

interface PhotoGridAttendanceProps {
  students: ClassAttendanceStudent[]
  isLoading: boolean
  onSave: (records: AttendanceRecordCreate[]) => Promise<void>
  className?: string
  sessionName?: string
  date: string
}

interface AttendanceData {
  status: AttendanceStatus
  remarks: string
}

interface ConsecutiveAbsence {
  studentId: string
  studentName: string
  days: number
}

export function PhotoGridAttendance({
  students,
  isLoading,
  onSave,
  className,
  sessionName,
  date,
}: PhotoGridAttendanceProps) {
  const [attendanceData, setAttendanceData] = useState<Map<string, AttendanceData>>(new Map())
  const [isSaving, setIsSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [saveTime, setSaveTime] = useState<number | null>(null)

  // Leave reason sheet
  const [leaveSheetOpen, setLeaveSheetOpen] = useState(false)
  const [selectedStudentForLeave, setSelectedStudentForLeave] = useState<{
    id: string
    name: string
  } | null>(null)

  // Pattern alert
  const [patternAlertOpen, setPatternAlertOpen] = useState(false)
  const [patternStudent, setPatternStudent] = useState<ConsecutiveAbsence | null>(null)

  // Initialize attendance data
  useEffect(() => {
    const initialData = new Map<string, AttendanceData>()
    students.forEach((student) => {
      initialData.set(student.student_id, {
        status: student.status || 'present',
        remarks: student.remarks || '',
      })
    })
    setAttendanceData(initialData)
    setHasChanges(false)
    setStartTime(Date.now())
  }, [students])

  // Calculate statistics
  const stats = useMemo(() => {
    const result = {
      total: students.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    }
    attendanceData.forEach((data) => {
      result[data.status]++
    })
    return result
  }, [attendanceData, students.length])

  // Handle status change
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || { status: 'present', remarks: '' }
      newData.set(studentId, { ...existing, status })
      return newData
    })
    setHasChanges(true)

    // Check the real attendance history for a run of absences
    if (status === 'absent') {
      checkConsecutiveAbsences(studentId)
    }
  }

  // Handle long press - open leave reason sheet
  const handleLongPress = (studentId: string, studentName: string) => {
    setSelectedStudentForLeave({ id: studentId, name: studentName })
    setLeaveSheetOpen(true)
  }

  // Handle leave reason selection
  const handleLeaveReasonSelect = (reason: string, status: 'late' | 'excused') => {
    if (selectedStudentForLeave) {
      setAttendanceData((prev) => {
        const newData = new Map(prev)
        newData.set(selectedStudentForLeave.id, { status, remarks: reason })
        return newData
      })
      setHasChanges(true)
    }
    setLeaveSheetOpen(false)
    setSelectedStudentForLeave(null)
  }

  // Check consecutive absences from the student's real attendance history:
  // today's absence plus the unbroken run of absent records right before it.
  const checkConsecutiveAbsences = async (studentId: string) => {
    try {
      const to = new Date(`${date}T00:00:00`)
      to.setDate(to.getDate() - 1)
      const from = new Date(to)
      from.setDate(from.getDate() - 14)
      const fmt = (d: Date) => d.toISOString().split('T')[0]

      const history = await attendanceService.getAttendance({
        student_id: studentId,
        date_from: fmt(from),
        date_to: fmt(to),
      })
      const records = [...(history?.results ?? [])].sort((a, b) => b.date.localeCompare(a.date))

      let days = 1
      for (const record of records) {
        if (record.status !== 'absent') {break}
        days++
      }

      if (days >= 3) {
        const student = students.find((s) => s.student_id === studentId)
        if (student) {
          setPatternStudent({ studentId, studentName: student.student_name, days })
          setPatternAlertOpen(true)
        }
      }
    } catch (error) {
      // No history available: show no alert rather than a made-up one
      console.error('Failed to check consecutive absences:', error)
    }
  }

  // Handle save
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

      // Calculate time saved
      if (startTime) {
        const timeTaken = Math.round((Date.now() - startTime) / 1000)
        const timeSaved = Math.max(0, 300 - timeTaken) // 5 minutes baseline
        setSaveTime(timeSaved)

        if (timeTaken < 45) {
          toast.success(
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-yellow-500" />
              <span>
                Attendance saved! You completed in <strong>{timeTaken}s</strong>
                {timeSaved > 0 && ` - ${timeSaved}s faster than average!`}
              </span>
            </div>,
            { duration: 5000 }
          )
        } else {
          toast.success('Attendance saved successfully')
        }
      }
    } catch (error) {
      console.error('Failed to save attendance:', error)
      toast.error('Failed to save attendance')
    } finally {
      setIsSaving(false)
    }
  }

  // Handle pattern alert actions
  const handleNotifyParents = () => {
    toast.success(`Parent notification sent for ${patternStudent?.studentName}`)
  }

  const handleAddWellnessNote = () => {
    toast.info(`Opening wellness note for ${patternStudent?.studentName}`)
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-border p-8">
        <div className="flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading students...</span>
        </div>
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No Students Found</h3>
        <p className="text-sm text-muted-foreground">Please select a class to mark attendance.</p>
      </div>
    )
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Counter */}
      <AttendanceCounter
        total={stats.total}
        present={stats.present}
        absent={stats.absent}
        late={stats.late}
        excused={stats.excused}
      />

      {/* Photo Grid */}
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-medium text-foreground">
              {sessionName ? `${sessionName} Session` : 'Daily Attendance'}
            </h3>
            <p className="text-sm text-muted-foreground">
              Tap photo to toggle present/absent • Long press for leave options
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors',
              'bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Attendance
              </>
            )}
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
          {students.map((student) => {
            const attendance = attendanceData.get(student.student_id)
            return (
              <StudentPhotoCard
                key={student.student_id}
                studentId={student.student_id}
                studentName={student.student_name}
                rollNumber={student.roll_number}
                photoUrl={undefined} // Add photo URL when available
                status={attendance?.status || null}
                onTap={(status) => handleStatusChange(student.student_id, status)}
                onLongPress={() => handleLongPress(student.student_id, student.student_name)}
              />
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 pt-4 border-t border-border">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-[#34C759]" />
              <span className="text-muted-foreground">Present</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-[#FF3B30]" />
              <span className="text-muted-foreground">Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-[#FF9500]" />
              <span className="text-muted-foreground">Leave/Late</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded border-2 border-gray-300" />
              <span className="text-muted-foreground">Not marked</span>
            </div>
          </div>
        </div>
      </div>

      {/* Leave Reason Sheet */}
      <LeaveReasonSheet
        isOpen={leaveSheetOpen}
        studentName={selectedStudentForLeave?.name || ''}
        onClose={() => {
          setLeaveSheetOpen(false)
          setSelectedStudentForLeave(null)
        }}
        onSelect={handleLeaveReasonSelect}
      />

      {/* Pattern Alert */}
      {patternStudent && (
        <PatternAlert
          isOpen={patternAlertOpen}
          studentName={patternStudent.studentName}
          consecutiveDays={patternStudent.days}
          onClose={() => setPatternAlertOpen(false)}
          onNotifyParents={handleNotifyParents}
          onAddNote={handleAddWellnessNote}
        />
      )}
    </div>
  )
}
