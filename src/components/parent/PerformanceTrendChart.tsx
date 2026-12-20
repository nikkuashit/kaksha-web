/**
 * Performance Trend Chart Component
 * Shows student performance trend across exams
 */

import { intlLocale } from '@/lib/locale'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { TrendingUp, Loader2 } from 'lucide-react'
import { useStudentPerformanceTrend } from '../../hooks/useExams'

interface PerformanceTrendChartProps {
  studentId: string
  studentName: string
  academicYearId: string
}

export function PerformanceTrendChart({
  studentId,
  studentName,
  academicYearId,
}: PerformanceTrendChartProps) {
  const { data: trendData, isLoading, error } = useStudentPerformanceTrend(studentId, academicYearId)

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
        <div className="text-center py-12 text-red-600">
          Failed to load performance trend
        </div>
      </div>
    )
  }

  if (!trendData || trendData.trend_data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Performance Trend</h3>
        <div className="text-center py-12">
          <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No performance data available yet</p>
        </div>
      </div>
    )
  }

  const chartData = trendData.trend_data.map((item) => ({
    exam: item.exam_type_name,
    percentage: item.percentage,
    rank: item.rank || 0,
  }))

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving':
        return 'text-green-600 bg-green-50'
      case 'declining':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const getTrendLabel = (trend: string) => {
    switch (trend) {
      case 'improving':
        return 'Improving Trend'
      case 'declining':
        return 'Declining Trend'
      default:
        return 'Stable Trend'
    }
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-gradient-to-r from-primary/10 to-purple-500/10">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Performance Trend</h3>
            <p className="text-sm text-muted-foreground mt-1">{studentName}</p>
          </div>
          <div className={`px-3 py-1.5 rounded-full ${getTrendColor(trendData.overall_trend)}`}>
            <span className="text-sm font-medium">{getTrendLabel(trendData.overall_trend)}</span>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="p-6 border-b border-border bg-muted/30">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Total Exams</p>
            <p className="text-2xl font-bold text-foreground">{trendData.trend_data.length}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Average Score</p>
            <p className="text-2xl font-bold text-primary">
              {trendData.average_percentage.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Latest Score</p>
            <p className="text-2xl font-bold text-foreground">
              {trendData.trend_data[trendData.trend_data.length - 1]?.percentage.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="p-6">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="exam"
              className="text-xs"
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis className="text-xs" domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="percentage"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ fill: '#3b82f6', r: 5 }}
              activeDot={{ r: 8 }}
              name="Percentage"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Results Table */}
      <div className="p-6 border-t border-border">
        <h4 className="text-sm font-semibold text-foreground mb-3">Exam-wise Details</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 border-b border-border">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">Exam Type</th>
                <th className="px-4 py-2 text-center font-semibold">Date</th>
                <th className="px-4 py-2 text-center font-semibold">Percentage</th>
                <th className="px-4 py-2 text-center font-semibold">Grade</th>
                <th className="px-4 py-2 text-center font-semibold">Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {trendData.trend_data.map((item, index) => (
                <tr key={index} className="hover:bg-muted/30">
                  <td className="px-4 py-2">{item.exam_type_name}</td>
                  <td className="px-4 py-2 text-center text-muted-foreground">
                    {new Date(item.exam_date).toLocaleDateString(intlLocale())}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <span className="font-semibold text-primary">{item.percentage.toFixed(1)}%</span>
                  </td>
                  <td className="px-4 py-2 text-center">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-bold rounded ${
                        item.grade === 'A' || item.grade === 'A+'
                          ? 'bg-green-100 text-green-700'
                          : item.grade === 'B'
                            ? 'bg-blue-100 text-blue-700'
                            : item.grade === 'C'
                              ? 'bg-yellow-100 text-yellow-700'
                              : item.grade === 'D' || item.grade === 'F'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {item.grade || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-center font-medium">
                    {item.rank ? `#${item.rank}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
