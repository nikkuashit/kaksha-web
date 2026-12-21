/**
 * MarksEntrySheet Component
 * Grid for entering student marks for an exam
 */

import { useState, useEffect } from 'react'
import { Save, Loader2, FileSpreadsheet, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import type { ExamMarkEntry, BulkMarkEntry } from '../../../types/exams.types'
import { apiErrorMessage } from '../../../lib/apiError'

interface MarksEntrySheetProps {
  examId: string
  examName: string
  maxMarks: number
  passingMarks: number
  students: ExamMarkEntry[]
  isLoading: boolean
  isLocked: boolean
  onSave: (marks: BulkMarkEntry[]) => Promise<void>
}

export function MarksEntrySheet({
  examId,
  examName,
  maxMarks,
  passingMarks,
  students,
  isLoading,
  isLocked,
  onSave,
}: MarksEntrySheetProps) {
  const [marksData, setMarksData] = useState<Map<string, BulkMarkEntry>>(new Map())
  const [isSaving, setIsSaving] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // Initialize marks data from students
  useEffect(() => {
    const initialData = new Map<string, BulkMarkEntry>()
    students.forEach((student) => {
      initialData.set(student.student_id, {
        student_id: student.student_id,
        marks_obtained: student.marks_obtained,
        is_absent: student.is_absent,
        remarks: student.remarks,
      })
    })
    setMarksData(initialData)
    setHasChanges(false)
  }, [students])

  const handleMarksChange = (studentId: string, value: string) => {
    const numValue = value === '' ? null : Number(value)

    // Validate max marks
    if (numValue !== null && numValue > maxMarks) {
      toast.error(`Marks cannot exceed ${maxMarks}`)
      return
    }
    if (numValue !== null && numValue < 0) {
      toast.error('Marks cannot be negative')
      return
    }

    setMarksData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || {
        student_id: studentId,
        marks_obtained: null,
        is_absent: false,
        remarks: '',
      }
      newData.set(studentId, {
        ...existing,
        marks_obtained: numValue,
        is_absent: false, // Clear absent if marks entered
      })
      return newData
    })
    setHasChanges(true)
  }

  const handleAbsentToggle = (studentId: string, isAbsent: boolean) => {
    setMarksData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || {
        student_id: studentId,
        marks_obtained: null,
        is_absent: false,
        remarks: '',
      }
      newData.set(studentId, {
        ...existing,
        marks_obtained: isAbsent ? null : existing.marks_obtained,
        is_absent: isAbsent,
      })
      return newData
    })
    setHasChanges(true)
  }

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setMarksData((prev) => {
      const newData = new Map(prev)
      const existing = newData.get(studentId) || {
        student_id: studentId,
        marks_obtained: null,
        is_absent: false,
        remarks: '',
      }
      newData.set(studentId, { ...existing, remarks })
      return newData
    })
    setHasChanges(true)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const marks = Array.from(marksData.values())
      await onSave(marks)
      setHasChanges(false)
      toast.success('Marks saved successfully')
    } catch (error) {
      console.error('Failed to save marks:', error)
      toast.error(await apiErrorMessage(error, 'Failed to save marks'))
    } finally {
      setIsSaving(false)
    }
  }

  // Calculate statistics
  const stats = {
    total: students.length,
    entered: 0,
    absent: 0,
    passed: 0,
    failed: 0,
    pending: 0,
  }

  marksData.forEach((entry) => {
    if (entry.is_absent) {
      stats.absent++
    } else if (entry.marks_obtained !== null) {
      stats.entered++
      if (entry.marks_obtained >= passingMarks) {
        stats.passed++
      } else {
        stats.failed++
      }
    } else {
      stats.pending++
    }
  })

  const getGradeColor = (marks: number | null, isAbsent: boolean): string => {
    if (isAbsent) return 'text-gray-500'
    if (marks === null) return 'text-muted-foreground'
    if (marks >= passingMarks) return 'text-green-600'
    return 'text-red-600'
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-border p-8">
        <div className="flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading marks sheet...</span>
        </div>
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-8 text-center">
        <FileSpreadsheet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No Students Found</h3>
        <p className="text-sm text-muted-foreground">
          No students are enrolled in this class.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header with info and actions */}
      <div className="bg-white rounded-xl border border-border p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-medium text-foreground">{examName}</h3>
            <p className="text-sm text-muted-foreground">
              Maximum Marks: {maxMarks} | Passing Marks: {passingMarks}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isLocked && (
              <span className="px-3 py-1.5 text-sm font-medium text-amber-700 bg-amber-100 rounded-lg">
                Exam Locked
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving || !hasChanges || isLocked}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Marks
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
            <div className="text-2xl font-bold text-blue-600">{stats.entered}</div>
            <div className="text-xs text-muted-foreground">Entered</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.passed}</div>
            <div className="text-xs text-muted-foreground">Passed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
            <div className="text-xs text-muted-foreground">Failed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-500">{stats.absent}</div>
            <div className="text-xs text-muted-foreground">Absent</div>
          </div>
        </div>
      </div>

      {/* Marks Entry Grid */}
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
                <th className="px-4 py-3 text-center text-sm font-semibold text-foreground w-32">
                  Marks
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-foreground w-24">
                  Absent
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-foreground w-24">
                  %
                </th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-foreground w-20">
                  Grade
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student, index) => {
                const entry = marksData.get(student.student_id)
                const marks = entry?.marks_obtained ?? null
                const isAbsent = entry?.is_absent ?? false
                const remarks = entry?.remarks ?? ''
                const percentage = marks !== null ? (marks / maxMarks) * 100 : null

                return (
                  <tr key={student.student_id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {student.roll_number || index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-foreground">{student.student_name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={marks ?? ''}
                        onChange={(e) => handleMarksChange(student.student_id, e.target.value)}
                        disabled={isAbsent || isLocked}
                        min="0"
                        max={maxMarks}
                        placeholder={isAbsent ? 'AB' : '-'}
                        className={`w-full px-3 py-1.5 text-sm text-center border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                          isAbsent
                            ? 'bg-gray-100 text-gray-500'
                            : marks !== null && marks < passingMarks
                              ? 'border-red-300 bg-red-50'
                              : marks !== null && marks >= passingMarks
                                ? 'border-green-300 bg-green-50'
                                : 'border-border'
                        } disabled:opacity-50`}
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleAbsentToggle(student.student_id, !isAbsent)}
                        disabled={isLocked}
                        className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                          isAbsent
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                        }`}
                        title={isAbsent ? 'Mark Present' : 'Mark Absent'}
                      >
                        {isAbsent ? (
                          <X className="w-4 h-4" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getGradeColor(marks, isAbsent)}`}>
                        {isAbsent ? '-' : percentage !== null ? `${percentage.toFixed(1)}%` : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${getGradeColor(marks, isAbsent)}`}>
                        {isAbsent
                          ? 'AB'
                          : marks !== null
                            ? marks >= passingMarks
                              ? 'P'
                              : 'F'
                            : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={remarks}
                        onChange={(e) => handleRemarksChange(student.student_id, e.target.value)}
                        disabled={isLocked}
                        placeholder="Add remarks..."
                        className="w-full px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white rounded-xl border border-border p-4">
        <h4 className="text-sm font-medium text-foreground mb-3">Legend</h4>
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-100 border border-green-300" />
            <span className="text-muted-foreground">Passed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-red-100 border border-red-300" />
            <span className="text-muted-foreground">Failed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gray-100 border border-gray-300" />
            <span className="text-muted-foreground">Absent</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">P = Pass | F = Fail | AB = Absent</span>
          </div>
        </div>
      </div>
    </div>
  )
}
