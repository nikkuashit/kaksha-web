/**
 * Staff Grades Page
 * Enter and manage student grades
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  FileSpreadsheet,
  Search,
  Save,
  Loader2,
  Download,
  Plus,
  ChevronDown,
  Users,
} from 'lucide-react'

export const Route = createFileRoute('/staff/grades')({
  component: StaffGrades,
})

interface StudentGrade {
  id: number
  name: string
  rollNo: string
  grades: Record<string, number | null>
}

function StaffGrades() {
  const [selectedClass, setSelectedClass] = useState('1')
  const [selectedExam, setSelectedExam] = useState('unit_test_1')
  const [search, setSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Mock data
  const classes = [
    { id: '1', name: 'Class 10-A', subject: 'Mathematics' },
    { id: '2', name: 'Class 9-B', subject: 'Mathematics' },
    { id: '3', name: 'Class 11-A', subject: 'Mathematics' },
    { id: '4', name: 'Class 8-C', subject: 'Mathematics' },
    { id: '5', name: 'Class 10-B', subject: 'Mathematics' },
  ]

  const exams = [
    { id: 'unit_test_1', name: 'Unit Test 1', maxMarks: 25 },
    { id: 'unit_test_2', name: 'Unit Test 2', maxMarks: 25 },
    { id: 'half_yearly', name: 'Half Yearly', maxMarks: 100 },
    { id: 'unit_test_3', name: 'Unit Test 3', maxMarks: 25 },
    { id: 'annual', name: 'Annual Exam', maxMarks: 100 },
  ]

  const selectedExamData = exams.find((e) => e.id === selectedExam)

  const [students, setStudents] = useState<StudentGrade[]>([
    { id: 1, name: 'Aarav Sharma', rollNo: '001', grades: { unit_test_1: 22, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 2, name: 'Ananya Patel', rollNo: '002', grades: { unit_test_1: 24, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 3, name: 'Arjun Singh', rollNo: '003', grades: { unit_test_1: 18, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 4, name: 'Diya Gupta', rollNo: '004', grades: { unit_test_1: 25, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 5, name: 'Ishaan Verma', rollNo: '005', grades: { unit_test_1: 20, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 6, name: 'Kavya Reddy', rollNo: '006', grades: { unit_test_1: 23, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 7, name: 'Krish Kumar', rollNo: '007', grades: { unit_test_1: 19, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 8, name: 'Meera Joshi', rollNo: '008', grades: { unit_test_1: 21, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 9, name: 'Neha Iyer', rollNo: '009', grades: { unit_test_1: null, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
    { id: 10, name: 'Rohan Das', rollNo: '010', grades: { unit_test_1: 17, unit_test_2: null, half_yearly: null, unit_test_3: null, annual: null } },
  ])

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(search.toLowerCase())
  )

  const updateGrade = (studentId: number, examId: string, value: string) => {
    const numValue = value === '' ? null : Math.min(Math.max(0, parseInt(value) || 0), selectedExamData?.maxMarks || 100)
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? { ...s, grades: { ...s.grades, [examId]: numValue } }
          : s
      )
    )
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // TODO: Call API to save grades
      await new Promise((resolve) => setTimeout(resolve, 1000))
      alert('Grades saved successfully!')
    } catch (error) {
      console.error('Failed to save grades:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const getGradeStats = () => {
    const grades = students
      .map((s) => s.grades[selectedExam])
      .filter((g): g is number => g !== null)

    if (grades.length === 0) return { avg: 0, highest: 0, lowest: 0, entered: 0, pending: students.length }

    return {
      avg: Math.round(grades.reduce((a, b) => a + b, 0) / grades.length),
      highest: Math.max(...grades),
      lowest: Math.min(...grades),
      entered: grades.length,
      pending: students.length - grades.length,
    }
  }

  const stats = getGradeStats()

  const getGradeColor = (grade: number | null) => {
    if (grade === null) return ''
    const percentage = (grade / (selectedExamData?.maxMarks || 100)) * 100
    if (percentage >= 90) return 'text-emerald-600 bg-emerald-50'
    if (percentage >= 75) return 'text-blue-600 bg-blue-50'
    if (percentage >= 60) return 'text-amber-600 bg-amber-50'
    if (percentage >= 40) return 'text-orange-600 bg-orange-50'
    return 'text-red-600 bg-red-50'
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Grades</h1>
            <p className="text-muted-foreground mt-1">
              Enter and manage student grades
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isSaving ? 'Saving...' : 'Save Grades'}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Select Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} - {cls.subject}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Select Exam
              </label>
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                {exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.name} (Max: {exam.maxMarks})
                  </option>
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
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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
        </div>

        {/* Grades Table */}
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
                    {selectedExamData?.name} ({selectedExamData?.maxMarks})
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
                  const grade = student.grades[selectedExam]
                  const percentage = grade !== null ? Math.round((grade / (selectedExamData?.maxMarks || 100)) * 100) : null
                  const letterGrade = percentage !== null
                    ? percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : percentage >= 60 ? 'B' : percentage >= 50 ? 'C' : percentage >= 40 ? 'D' : 'F'
                    : '-'

                  return (
                    <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-foreground">
                        {student.rollNo}
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground">{student.name}</td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={selectedExamData?.maxMarks}
                          value={grade ?? ''}
                          onChange={(e) => updateGrade(student.id, selectedExam, e.target.value)}
                          placeholder="-"
                          className="w-20 px-3 py-1.5 text-center border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {percentage !== null ? (
                          <span className={`inline-block px-2 py-1 text-sm font-medium rounded ${getGradeColor(grade)}`}>
                            {percentage}%
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-3 py-1 text-sm font-bold rounded ${getGradeColor(grade)}`}>
                          {letterGrade}
                        </span>
                      </td>
                    </tr>
                  )
                })}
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
      </div>
    </StaffLayout>
  )
}
