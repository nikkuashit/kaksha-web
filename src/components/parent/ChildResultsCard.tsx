/**
 * Child Results Card Component
 * Displays exam results for a specific child
 */

import { Award, BookOpen, TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ExamResult {
  exam_type: string
  subjects: Array<{
    subject_name: string
    max_marks: number
    marks_obtained: number | null
    percentage: number | null
    grade: string | null
  }>
  total_percentage: number
}

interface ChildResultsCardProps {
  studentName: string
  rollNumber: string
  className: string
  results: ExamResult[]
  overallPercentage: number
  overallGrade: string | null
  trend?: 'improving' | 'declining' | 'stable'
}

export function ChildResultsCard({
  studentName,
  rollNumber,
  className,
  results,
  overallPercentage,
  overallGrade,
  trend = 'stable',
}: ChildResultsCardProps) {
  const getTrendIcon = () => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="w-5 h-5 text-green-600" />
      case 'declining':
        return <TrendingDown className="w-5 h-5 text-red-600" />
      default:
        return <Minus className="w-5 h-5 text-gray-600" />
    }
  }

  const getTrendText = () => {
    switch (trend) {
      case 'improving':
        return 'Performance improving'
      case 'declining':
        return 'Needs attention'
      default:
        return 'Stable performance'
    }
  }

  const getTrendColor = () => {
    switch (trend) {
      case 'improving':
        return 'text-green-600 bg-green-50'
      case 'declining':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-gradient-to-r from-primary/10 to-purple-500/10">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-semibold text-foreground">{studentName}</h3>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span>Roll No: {rollNumber}</span>
              <span>•</span>
              <span>{className}</span>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${getTrendColor()}`}>
            {getTrendIcon()}
            <span className="text-sm font-medium">{getTrendText()}</span>
          </div>
        </div>
      </div>

      {/* Overall Performance */}
      <div className="p-6 border-b border-border bg-muted/30">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-lg border border-border">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Award className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Overall %</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{overallPercentage.toFixed(1)}%</p>
          </div>
          <div className="p-4 bg-white rounded-lg border border-border">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <BookOpen className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Grade</span>
            </div>
            <p className="text-3xl font-bold text-foreground">{overallGrade || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Exam Results */}
      <div className="p-6">
        <h4 className="text-sm font-semibold text-foreground mb-4">Exam-wise Performance</h4>
        <div className="space-y-4">
          {results.map((result, index) => (
            <div key={index} className="border border-border bg-card rounded-lg overflow-hidden">
              {/* Exam Type Header */}
              <div className="p-3 bg-muted/30 border-b border-border">
                <div className="flex items-center justify-between">
                  <h5 className="font-medium text-foreground">{result.exam_type}</h5>
                  <span className="text-lg font-bold text-primary">
                    {result.total_percentage.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Subject Details */}
              <div className="divide-y divide-border">
                {result.subjects.map((subject, subIndex) => (
                  <div key={subIndex} className="p-3 hover:bg-muted/20 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-foreground text-sm">{subject.subject_name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Max: {subject.max_marks}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-semibold text-foreground">
                            {subject.marks_obtained !== null ? subject.marks_obtained : 'AB'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {subject.percentage !== null ? `${subject.percentage.toFixed(1)}%` : '-'}
                          </p>
                        </div>
                        <div className="w-12 text-center">
                          <span
                            className={`inline-block px-2 py-1 text-xs font-bold rounded ${
                              subject.grade === 'A' || subject.grade === 'A+'
                                ? 'bg-green-100 text-green-700'
                                : subject.grade === 'B'
                                  ? 'bg-blue-100 text-blue-700'
                                  : subject.grade === 'C'
                                    ? 'bg-yellow-100 text-yellow-700'
                                    : subject.grade === 'D' || subject.grade === 'F'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {subject.grade || '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {results.length === 0 && (
          <div className="text-center py-8 bg-muted/20 rounded-lg">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No exam results available yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
