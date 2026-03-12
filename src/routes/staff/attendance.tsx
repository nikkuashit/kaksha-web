/**
 * Staff Attendance Page
 * Mark and view attendance for assigned classes
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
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
} from 'lucide-react'

export const Route = createFileRoute('/staff/attendance')({
  component: StaffAttendance,
})

type AttendanceStatus = 'present' | 'absent' | 'late' | null

interface Student {
  id: number
  name: string
  rollNo: string
  status: AttendanceStatus
}

function StaffAttendance() {
  const [selectedClass, setSelectedClass] = useState('1')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [search, setSearch] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Mock data
  const classes = [
    { id: '1', name: 'Class 10-A' },
    { id: '2', name: 'Class 9-B' },
    { id: '3', name: 'Class 11-A' },
    { id: '4', name: 'Class 8-C' },
    { id: '5', name: 'Class 10-B' },
  ]

  const [students, setStudents] = useState<Student[]>([
    { id: 1, name: 'Aarav Sharma', rollNo: '001', status: null },
    { id: 2, name: 'Ananya Patel', rollNo: '002', status: null },
    { id: 3, name: 'Arjun Singh', rollNo: '003', status: null },
    { id: 4, name: 'Diya Gupta', rollNo: '004', status: null },
    { id: 5, name: 'Ishaan Verma', rollNo: '005', status: null },
    { id: 6, name: 'Kavya Reddy', rollNo: '006', status: null },
    { id: 7, name: 'Krish Kumar', rollNo: '007', status: null },
    { id: 8, name: 'Meera Joshi', rollNo: '008', status: null },
    { id: 9, name: 'Neha Iyer', rollNo: '009', status: null },
    { id: 10, name: 'Rohan Das', rollNo: '010', status: null },
    { id: 11, name: 'Saanvi Nair', rollNo: '011', status: null },
    { id: 12, name: 'Tanvi Mehta', rollNo: '012', status: null },
    { id: 13, name: 'Ved Saxena', rollNo: '013', status: null },
    { id: 14, name: 'Vivaan Choudhury', rollNo: '014', status: null },
    { id: 15, name: 'Zara Khan', rollNo: '015', status: null },
  ])

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(search.toLowerCase())
  )

  const updateStatus = (studentId: number, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s))
    )
  }

  const markAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' })))
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      // TODO: Call API to save attendance
      await new Promise((resolve) => setTimeout(resolve, 1000))
      alert('Attendance saved successfully!')
    } catch (error) {
      console.error('Failed to save attendance:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const stats = {
    total: students.length,
    present: students.filter((s) => s.status === 'present').length,
    absent: students.filter((s) => s.status === 'absent').length,
    late: students.filter((s) => s.status === 'late').length,
    notMarked: students.filter((s) => s.status === null).length,
  }

  const changeDate = (days: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + days)
    setSelectedDate(date.toISOString().split('T')[0])
  }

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
            disabled={isSaving || stats.notMarked > 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isSaving ? 'Saving...' : 'Save Attendance'}
          </button>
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
                    {cls.name}
                  </option>
                ))}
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

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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
                  <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-foreground">
                      {student.rollNo}
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">{student.name}</td>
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
                      {student.status === null && (
                        <span className="text-xs text-muted-foreground">Not marked</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => updateStatus(student.id, 'present')}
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
                          onClick={() => updateStatus(student.id, 'absent')}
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
                          onClick={() => updateStatus(student.id, 'late')}
                          className={`p-2 rounded-lg transition-colors ${
                            student.status === 'late'
                              ? 'bg-amber-600 text-white'
                              : 'bg-amber-100 text-amber-600 hover:bg-amber-200'
                          }`}
                          title="Late"
                        >
                          <Clock className="w-4 h-4" />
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
      </div>
    </StaffLayout>
  )
}
