import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useState, useMemo } from 'react'
import {
  useGradeDistribution,
  useExportReport,
} from '@/hooks/useReports'
import { AcademicReportFilters, ReportFormat } from '@/types/reports.types'
import { DonutChart } from '@/components/charts'
import type { DonutChartDataPoint } from '@/components/charts/DonutChart'
import { LineChart } from '@/components/charts'
import type { LineChartSeries, LineChartDataPoint } from '@/components/charts/LineChart'
import {
  Download,
  Filter,
  Loader2,
  Award,
  TrendingUp,
  BookOpen,
  GraduationCap,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/reports/academics')({
  component: AcademicReportsPage,
})

function AcademicReportsPage() {
  const [filters, setFilters] = useState<AcademicReportFilters>({})
  const [showFilters, setShowFilters] = useState(false)
  const [selectedExam, setSelectedExam] = useState<string>('')

  const { data: gradeDistribution, isLoading } = useGradeDistribution(filters)
  const exportMutation = useExportReport()

  const handleExport = async (format: ReportFormat) => {
    try {
      const result = await exportMutation.mutateAsync({
        report_type: 'academic',
        format,
        filters,
      })

      const link = document.createElement('a')
      link.href = result.file_url
      link.download = result.file_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast.success(`Report exported successfully as ${format.toUpperCase()}`)
    } catch (err) {
      toast.error('Failed to export report')
      console.error('Export error:', err)
    }
  }

  const handleFilterChange = (key: keyof AcademicReportFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }))
  }

  // Prepare grade distribution donut chart
  const gradeDistributionData: DonutChartDataPoint[] = useMemo(() => {
    if (!gradeDistribution?.distribution) {return []}

    const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6']
    return gradeDistribution.distribution.map((item, index) => ({
      label: item.grade,
      value: item.count,
      color: colors[index % colors.length],
    }))
  }, [gradeDistribution])

  // Prepare subject-wise performance data
  const subjectPerformanceData: LineChartSeries[] = useMemo(() => {
    if (!gradeDistribution?.subject_wise_distribution) {return []}

    const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899']

    return gradeDistribution.subject_wise_distribution.slice(0, 5).map((subject, index) => {
      const data: LineChartDataPoint[] = subject.distribution.map(grade => ({
        label: grade.grade,
        value: grade.percentage,
      }))

      return {
        name: subject.subject_name,
        data,
        color: colors[index % colors.length],
      }
    })
  }, [gradeDistribution])

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">Academic Reports</h2>
            <p className="text-muted-foreground">
              View exam results, student progress, subject analysis, and grade distribution
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-gray-50"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <div className="relative group">
              <button
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                disabled={exportMutation.isPending}
              >
                {exportMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Export
              </button>
              <div className="absolute right-0 mt-2 w-40 bg-white border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={() => handleExport('pdf')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 first:rounded-t-lg"
                >
                  Export as PDF
                </button>
                <button
                  onClick={() => handleExport('excel')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50"
                >
                  Export as Excel
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 last:rounded-b-lg"
                >
                  Export as CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : gradeDistribution && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {gradeDistribution.total_students}
              </p>
              <p className="text-sm text-muted-foreground">Total Students</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <Award className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {gradeDistribution.distribution[0]?.grade || 'N/A'}
              </p>
              <p className="text-sm text-muted-foreground">Top Grade</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {gradeDistribution.subject_wise_distribution?.length || 0}
              </p>
              <p className="text-sm text-muted-foreground">Subjects</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">
                {gradeDistribution.exam_name || 'N/A'}
              </p>
              <p className="text-sm text-muted-foreground">Latest Exam</p>
            </div>
          </div>
        )}

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Filter Options</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Academic Year
                </label>
                <select
                  value={filters.academic_year || ''}
                  onChange={(e) => handleFilterChange('academic_year', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                >
                  <option value="">All Years</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2023-2024">2023-2024</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Exam
                </label>
                <select
                  value={filters.exam_id || ''}
                  onChange={(e) => handleFilterChange('exam_id', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                >
                  <option value="">All Exams</option>
                  <option value="1">Mid-Term</option>
                  <option value="2">Final</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Grade
                </label>
                <select
                  value={filters.grade || ''}
                  onChange={(e) => handleFilterChange('grade', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                >
                  <option value="">All Grades</option>
                  <option value="1">Grade 1</option>
                  <option value="2">Grade 2</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Subject
                </label>
                <select
                  value={filters.subject || ''}
                  onChange={(e) => handleFilterChange('subject', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                >
                  <option value="">All Subjects</option>
                  <option value="math">Mathematics</option>
                  <option value="science">Science</option>
                  <option value="english">English</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Grade Distribution Chart */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Grade Distribution</h3>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : gradeDistributionData.length > 0 ? (
              <DonutChart
                data={gradeDistributionData}
                width={500}
                height={300}
                showLegend
                showLabel
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>

          {/* Subject Performance Comparison */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Subject-wise Performance</h3>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : subjectPerformanceData.length > 0 ? (
              <LineChart
                series={subjectPerformanceData}
                width={500}
                height={300}
                showGrid
                showDots
                showLegend
                yAxisLabel="Percentage"
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Grade Distribution Table */}
        {gradeDistribution?.distribution && gradeDistribution.distribution.length > 0 && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Detailed Grade Distribution</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Count
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Percentage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Marks Range
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Distribution
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {gradeDistribution.distribution.map((grade) => (
                    <tr key={grade.grade} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {grade.grade}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {grade.count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {grade.percentage.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {grade.min_marks} - {grade.max_marks}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{ width: `${grade.percentage}%` }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Subject-wise Distribution Tables */}
        {gradeDistribution?.subject_wise_distribution && gradeDistribution.subject_wise_distribution.length > 0 && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Subject-wise Grade Distribution</h3>
            </div>
            <div className="p-6 space-y-6">
              {gradeDistribution.subject_wise_distribution.map((subject) => (
                <div key={subject.subject_name}>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">{subject.subject_name}</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          {subject.distribution.map((grade) => (
                            <th
                              key={grade.grade}
                              className="px-4 py-2 text-left text-xs font-medium text-gray-500"
                            >
                              {grade.grade}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          {subject.distribution.map((grade) => (
                            <td key={grade.grade} className="px-4 py-2 text-gray-900">
                              {grade.count} ({grade.percentage.toFixed(1)}%)
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
