/**
 * Staff Grades Page
 * Enter and manage student grades
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useMemo } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  FileSpreadsheet,
  Search,
  Save,
  Loader2,
  Download,
  Users,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Lock,
} from 'lucide-react'
import { useMyExams, useExamMarks, useExamTypes } from '../../hooks/useGrades'
import type { Exam, ExamStudentMark } from '../../types/grades.types'

export const Route = createFileRoute('/staff/grades')({
  component: StaffGrades,
})

function StaffGrades() {
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Fetch exams assigned to current staff (as teacher)
  const { exams, loading: examsLoading, error: examsError, refresh: refreshExams } = useMyExams()
  const { examTypes, loading: examTypesLoading } = useExamTypes()

  // Fetch marks for selected exam
  const {
    data: examData,
    students,
    loading: marksLoading,
    saving,
    error: marksError,
    isDirty,
    refresh: refreshMarks,
    updateStudentMark,
    save,
  } = useExamMarks(selectedExamId)

  // Auto-select first exam when loaded
  useEffect(() => {
    if (exams.length > 0 && !selectedExamId) {
      setSelectedExamId(exams[0].id)
    }
  }, [exams, selectedExamId])

  // Get selected exam details
  const selectedExam = useMemo(() => {
    return exams.find((e) => e.id === selectedExamId)
  }, [exams, selectedExamId])

  // Group exams by class for easier selection
  const examsByClass = useMemo(() => {
    const grouped: Record<string, Exam[]> = {}
    exams.forEach((exam) => {
      const key = `${exam.class_name ?? 'All Sections'} - ${exam.subject_name}`
      if (!grouped[key]) {
        grouped[key] = []
      }
      grouped[key].push(exam)
    })
    return grouped
  }, [exams])

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!search) {return students}
    const searchLower = search.toLowerCase()
    return students.filter(
      (student) =>
        student.student_name.toLowerCase().includes(searchLower) ||
        student.roll_number?.toLowerCase().includes(searchLower)
    )
  }, [students, search])

  // Calculate stats
  const stats = useMemo(() => {
    const marks = students
      .filter((s) => !s.is_absent && s.marks_obtained !== null)
      .map((s) => s.marks_obtained!)

    if (marks.length === 0) {
      return { avg: 0, highest: 0, lowest: 0, entered: 0, pending: students.length, absent: 0 }
    }

    const absentCount = students.filter((s) => s.is_absent).length
    const enteredCount = marks.length
    const pendingCount = students.length - enteredCount - absentCount

    return {
      avg: Math.round(marks.reduce((a, b) => a + b, 0) / marks.length),
      highest: Math.max(...marks),
      lowest: Math.min(...marks),
      entered: enteredCount,
      pending: pendingCount,
      absent: absentCount,
    }
  }, [students])

  const handleSave = async () => {
    setSaveError(null)
    setSaveSuccess(false)
    try {
      await save()
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch {
      setSaveError('Failed to save grades. Please try again.')
    }
  }

  const handleMarkChange = (studentId: string, value: string) => {
    if (!examData) {return}
    const numValue = value === '' ? null : Math.min(Math.max(0, parseInt(value, 10) || 0), examData.max_marks)
    updateStudentMark(studentId, numValue, false)
  }

  const handleAbsentToggle = (student: ExamStudentMark) => {
    updateStudentMark(student.student_id, null, !student.is_absent)
  }

  const getGradeColor = (percentage: number | null) => {
    if (percentage === null) {return ''}
    if (percentage >= 90) {return 'text-emerald-600 bg-emerald-50'}
    if (percentage >= 75) {return 'text-blue-600 bg-blue-50'}
    if (percentage >= 60) {return 'text-amber-600 bg-amber-50'}
    if (percentage >= 40) {return 'text-orange-600 bg-orange-50'}
    return 'text-red-600 bg-red-50'
  }

  const getLetterGrade = (percentage: number | null) => {
    if (percentage === null) {return '-'}
    if (percentage >= 90) {return 'A+'}
    if (percentage >= 80) {return 'A'}
    if (percentage >= 70) {return 'B+'}
    if (percentage >= 60) {return 'B'}
    if (percentage >= 50) {return 'C'}
    if (percentage >= 40) {return 'D'}
    return 'F'
  }

  const isLoading = examsLoading || examTypesLoading
  const error = examsError || marksError

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Grades</h1>
            <p className="text-muted-foreground mt-1">
              Enter and manage student grades for your exams
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                refreshExams()
                if (selectedExamId) {refreshMarks()}
              }}
              disabled={isLoading || marksLoading}
              className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading || marksLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !isDirty || !selectedExam || selectedExam.is_locked}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving ? 'Saving...' : 'Save Grades'}
            </button>
          </div>
        </div>

        {/* Success/Error Messages */}
        {saveSuccess && (
          <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700">
            <CheckCircle className="w-5 h-5" />
            Grades saved successfully!
          </div>
        )}
        {saveError && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <AlertCircle className="w-5 h-5" />
            {saveError}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            <span className="ml-3 text-muted-foreground">Loading exams...</span>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">Failed to load data</h3>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <button
              onClick={refreshExams}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        )}

        {/* No Exams State */}
        {!isLoading && !error && exams.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 bg-white rounded-lg border border-border">
            <FileSpreadsheet className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">No exams assigned</h3>
            <p className="text-sm text-muted-foreground">
              You don't have any exams assigned to you yet.
            </p>
          </div>
        )}

        {/* Main Content */}
        {!isLoading && !error && exams.length > 0 && (
          <>
            {/* Filters */}
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Select Exam
                  </label>
                  <select
                    value={selectedExamId || ''}
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                  >
                    {Object.entries(examsByClass).map(([classSubject, classExams]) => (
                      <optgroup key={classSubject} label={classSubject}>
                        {classExams.map((exam) => {
                          const examType = examTypes.find((t) => t.id === exam.exam_type)
                          return (
                            <option key={exam.id} value={exam.id}>
                              {examType?.name || 'Exam'} - {exam.name} (Max: {exam.max_marks})
                              {exam.is_locked ? ' [Locked]' : ''}
                            </option>
                          )
                        })}
                      </optgroup>
                    ))}
                  </select>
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

              {/* Exam Info */}
              {selectedExam && (
                <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Date:</span>
                    <span className="font-medium">
                      {selectedExam.exam_date ? new Date(selectedExam.exam_date).toLocaleDateString(intlLocale()) : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Max Marks:</span>
                    <span className="font-medium">{selectedExam.max_marks}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Passing:</span>
                    <span className="font-medium">{selectedExam.passing_marks}</span>
                  </div>
                  {selectedExam.is_locked && (
                    <div className="flex items-center gap-1 text-amber-600">
                      <Lock className="w-4 h-4" />
                      <span className="font-medium">Exam is locked</span>
                    </div>
                  )}
                  {selectedExam.is_published && (
                    <div className="flex items-center gap-1 text-emerald-600">
                      <CheckCircle className="w-4 h-4" />
                      <span className="font-medium">Published</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-white rounded-lg border border-border p-4 text-center">
                <p className="text-2xl font-bold text-foreground">{stats.avg}</p>
                <p className="text-sm text-muted-foreground">Average</p>
              </div>
              <div className="bg-emerald-50 rounded-lg border border-emerald-200 p-4 text-center">
                <p className="text-2xl font-bold text-emerald-600">{stats.highest}</p>
                <p className="text-sm text-emerald-600">Highest</p>
              </div>
              <div className="bg-red-50 rounded-lg border border-red-200 p-4 text-center">
                <p className="text-2xl font-bold text-red-600">{stats.lowest}</p>
                <p className="text-sm text-red-600">Lowest</p>
              </div>
              <div className="bg-blue-50 rounded-lg border border-blue-200 p-4 text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.entered}</p>
                <p className="text-sm text-blue-600">Entered</p>
              </div>
              <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 text-center">
                <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
                <p className="text-sm text-amber-600">Pending</p>
              </div>
              <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 text-center">
                <p className="text-2xl font-bold text-slate-600">{stats.absent}</p>
                <p className="text-sm text-slate-600">Absent</p>
              </div>
            </div>

            {/* Grades Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              {marksLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                  <span className="ml-3 text-muted-foreground">Loading students...</span>
                </div>
              ) : (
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
                          Marks ({examData?.max_marks || selectedExam?.max_marks || '-'})
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                          Absent
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                          Percentage
                        </th>
                        <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                          Grade
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredStudents.map((student) => {
                        const percentage = student.percentage !== null ? Math.round(student.percentage) : null
                        const letterGrade = student.is_absent ? 'AB' : getLetterGrade(percentage)
                        const isLocked = selectedExam?.is_locked

                        return (
                          <tr key={student.student_id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3 text-sm font-medium text-foreground">
                              {student.roll_number || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-foreground">{student.student_name}</td>
                            <td className="px-4 py-3 text-center">
                              <input
                                type="number"
                                min="0"
                                max={examData?.max_marks || selectedExam?.max_marks}
                                value={student.is_absent ? '' : (student.marks_obtained ?? '')}
                                onChange={(e) => handleMarkChange(student.student_id, e.target.value)}
                                disabled={student.is_absent || isLocked}
                                placeholder={student.is_absent ? 'AB' : '-'}
                                className="w-20 px-3 py-1.5 text-center border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => handleAbsentToggle(student)}
                                disabled={isLocked}
                                className={`px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors disabled:cursor-not-allowed ${
                                  student.is_absent
                                    ? 'bg-slate-600 text-white border-slate-600'
                                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {student.is_absent ? 'Yes' : 'No'}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {student.is_absent ? (
                                <span className="text-muted-foreground">-</span>
                              ) : percentage !== null ? (
                                <span className={`inline-block px-2 py-1 text-sm font-medium rounded ${getGradeColor(percentage)}`}>
                                  {percentage}%
                                </span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-block px-3 py-1 text-sm font-bold rounded ${
                                student.is_absent ? 'bg-slate-100 text-slate-600' : getGradeColor(percentage)
                              }`}>
                                {letterGrade}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {!marksLoading && filteredStudents.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-1">No students found</h3>
                  <p className="text-sm text-muted-foreground">
                    {search ? 'Try adjusting your search' : 'No students enrolled in this exam'}
                  </p>
                </div>
              )}
            </div>

            {/* Dirty State Warning */}
            {isDirty && (
              <div className="flex items-center gap-2 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700">
                <AlertCircle className="w-5 h-5" />
                You have unsaved changes. Don't forget to save before leaving!
              </div>
            )}
          </>
        )}
      </div>
    </StaffLayout>
  )
}
