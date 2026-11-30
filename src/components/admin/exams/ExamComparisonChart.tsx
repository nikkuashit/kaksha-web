/**
 * Exam Comparison Chart Component
 * Bar chart comparing performance across different exam types (UT1 vs UT2 vs Half-Yearly)
 */

import { Loader2, AlertCircle } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { useCompareExamTypes } from '../../../hooks/useExams'

interface ExamComparisonChartProps {
  classId: string
  examTypeIds: string[]
  academicYearId: string
  className: string
}

export function ExamComparisonChart({
  classId,
  examTypeIds,
  academicYearId,
  className,
}: ExamComparisonChartProps) {
  const { data: comparison, isLoading, error } = useCompareExamTypes(
    classId,
    examTypeIds,
    academicYearId
  )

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
          <span>Failed to load comparison data</span>
        </div>
      </div>
    )
  }

  if (!comparison || !comparison.comparisons || comparison.comparisons.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground">No comparison data available</p>
        </div>
      </div>
    )
  }

  const chartData = comparison.comparisons.map((comp) => ({
    name: comp.exam_type_name,
    'Average %': comp.average_percentage,
    'Pass Rate %': comp.pass_rate,
    'Highest Score': comp.highest_score,
  }))

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-muted/30">
        <h3 className="text-lg font-semibold text-foreground">Exam Type Comparison</h3>
        <p className="text-sm text-muted-foreground mt-1">
          {className} - {comparison.academic_year}
        </p>
      </div>

      <div className="p-6 space-y-6">
        {/* Chart */}
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="name" className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
              }}
            />
            <Legend />
            <Bar dataKey="Average %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Pass Rate %" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Highest Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>

        {/* Detailed Stats Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Exam Type</th>
                <th className="px-4 py-3 text-center font-semibold">Students</th>
                <th className="px-4 py-3 text-center font-semibold">Avg %</th>
                <th className="px-4 py-3 text-center font-semibold">Pass Rate</th>
                <th className="px-4 py-3 text-center font-semibold">Highest</th>
                <th className="px-4 py-3 text-center font-semibold">Lowest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {comparison.comparisons.map((comp) => (
                <tr key={comp.exam_type_id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{comp.exam_type_name}</td>
                  <td className="px-4 py-3 text-center">{comp.total_students}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-medium text-blue-600">
                      {comp.average_percentage.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-medium text-green-600">
                      {comp.pass_rate.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-medium text-amber-600">
                      {comp.highest_score.toFixed(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-muted-foreground">
                      {comp.lowest_score.toFixed(1)}
                    </span>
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
