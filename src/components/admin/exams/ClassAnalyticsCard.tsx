/**
 * Class Analytics Card Component
 * Displays pass rate, average score, and grade distribution for a class
 */

import { TrendingUp, Users, Award, AlertCircle, Loader2 } from 'lucide-react'
import { useClassAnalytics } from '../../../hooks/useExams'
import { GradeDistributionChart } from './lazyCharts'

interface ClassAnalyticsCardProps {
  classId: string
  examTypeId?: string
  academicYearId?: string
  className: string
}

export function ClassAnalyticsCard({
  classId,
  examTypeId,
  academicYearId,
  className,
}: ClassAnalyticsCardProps) {
  const { data: analytics, isLoading, error } = useClassAnalytics(classId, examTypeId, academicYearId)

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
          <AlertCircle className="w-6 h-6 mr-2" />
          <span>Failed to load analytics</span>
        </div>
      </div>
    )
  }

  if (!analytics) {
    return null
  }

  const passRate = analytics.pass_rate || 0
  const averagePercentage = analytics.average_percentage || 0

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-muted/30">
        <h3 className="text-lg font-semibold text-foreground">{className}</h3>
        {analytics.exam_type_name && (
          <p className="text-sm text-muted-foreground mt-1">{analytics.exam_type_name}</p>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Total Students */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <Users className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Students</span>
            </div>
            <p className="text-2xl font-bold text-blue-900">{analytics.total_students}</p>
          </div>

          {/* Pass Rate */}
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <TrendingUp className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Pass Rate</span>
            </div>
            <p className="text-2xl font-bold text-green-900">{passRate.toFixed(1)}%</p>
          </div>

          {/* Average Score */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <div className="flex items-center gap-2 text-amber-600 mb-2">
              <Award className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Avg Score</span>
            </div>
            <p className="text-2xl font-bold text-amber-900">{averagePercentage.toFixed(1)}%</p>
          </div>

          {/* Failed Count */}
          <div className="p-4 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-center gap-2 text-red-600 mb-2">
              <AlertCircle className="w-4 h-4" />
              <span className="text-xs font-medium uppercase">Failed</span>
            </div>
            <p className="text-2xl font-bold text-red-900">{analytics.fail_count || 0}</p>
          </div>
        </div>

        {/* Grade Distribution Chart */}
        {analytics.grade_distribution && analytics.grade_distribution.length > 0 && (
          <div className="pt-4 border-t border-border">
            <GradeDistributionChart
              data={analytics.grade_distribution}
              title="Grade Distribution"
              height={300}
            />
          </div>
        )}

        {/* Top Performers */}
        {analytics.top_performers && analytics.top_performers.length > 0 && (
          <div className="pt-4 border-t border-border">
            <h4 className="text-sm font-semibold text-foreground mb-3">Top Performers</h4>
            <div className="space-y-2">
              {analytics.top_performers.slice(0, 5).map((performer, index) => (
                <div
                  key={performer.student_id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                        index === 0
                          ? 'bg-yellow-100 text-yellow-700'
                          : index === 1
                            ? 'bg-gray-200 text-gray-700'
                            : index === 2
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {performer.rank}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{performer.student_name}</p>
                      <p className="text-xs text-muted-foreground">Roll: {performer.roll_number}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">{performer.percentage.toFixed(1)}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
