/**
 * At Risk Students Component
 * Displays students below performance threshold requiring attention
 */

import { AlertTriangle, UserX, Loader2 } from 'lucide-react'
import { useAtRiskStudents } from '../../../hooks/useExams'

interface AtRiskStudentsProps {
  classId: string
  threshold?: number
  academicYearId?: string
  className: string
}

export function AtRiskStudents({
  classId,
  threshold = 40,
  academicYearId,
  className,
}: AtRiskStudentsProps) {
  const { data, isLoading, error } = useAtRiskStudents(classId, threshold, academicYearId)

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="flex items-center justify-center py-12 text-red-600">
          <AlertTriangle className="w-6 h-6 mr-2" />
          <span>Failed to load at-risk students</span>
        </div>
      </div>
    )
  }

  if (!data || data.students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-green-600" />
          <h3 className="text-lg font-semibold text-foreground">At-Risk Students</h3>
        </div>
        <div className="text-center py-8 bg-green-50 rounded-lg border border-green-200">
          <p className="text-green-700 font-medium">No students below {threshold}% threshold</p>
          <p className="text-sm text-green-600 mt-1">All students are performing well!</p>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical':
        return 'bg-red-100 text-red-700 border-red-300'
      case 'warning':
        return 'bg-amber-100 text-amber-700 border-amber-300'
      case 'attention':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'critical':
        return 'Critical'
      case 'warning':
        return 'Warning'
      case 'attention':
        return 'Needs Attention'
      default:
        return status
    }
  }

  return (
    <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-red-50">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="text-lg font-semibold text-foreground">At-Risk Students</h3>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {className} - {data.students.length} students below {threshold}% threshold
            </p>
          </div>
        </div>
      </div>

      {/* Students List */}
      <div className="divide-y divide-border">
        {data.students.map((student) => (
          <div
            key={student.student_id}
            className="p-4 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-start gap-4">
              {/* Alert Icon */}
              <div className="flex-shrink-0 mt-1">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <UserX className="w-5 h-5 text-red-600" />
                </div>
              </div>

              {/* Student Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-foreground">{student.student_name}</h4>
                  <span
                    className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusColor(
                      student.status
                    )}`}
                  >
                    {getStatusLabel(student.status)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  Roll No: {student.roll_number}
                </p>

                {/* Performance Stats */}
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">Average Score</p>
                    <p className="text-lg font-bold text-red-600">
                      {student.average_percentage.toFixed(1)}%
                    </p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">Failing Subjects</p>
                    <p className="text-lg font-bold text-foreground">
                      {student.failing_subjects}/{student.total_subjects}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="flex-shrink-0">
                <button className="px-3 py-1.5 text-xs font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors">
                  View Details
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary Footer */}
      <div className="p-4 border-t border-border bg-muted/30">
        <div className="grid grid-cols-3 gap-4 text-center text-sm">
          <div>
            <p className="text-muted-foreground">Critical</p>
            <p className="font-bold text-red-600">
              {data.students.filter((s) => s.status === 'critical').length}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Warning</p>
            <p className="font-bold text-amber-600">
              {data.students.filter((s) => s.status === 'warning').length}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Attention</p>
            <p className="font-bold text-yellow-600">
              {data.students.filter((s) => s.status === 'attention').length}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
