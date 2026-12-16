import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useState, useMemo } from 'react'
import {
  useGradeDistribution,
  useSubjectAnalysis,
  useExportReport,
} from '@/hooks/useReports'
import { useExams } from '@/hooks/useExams'
import { useSubjects } from '@/hooks/useAcademics'
import { AcademicReportFilters, ReportFormat } from '@/types/reports.types'
import { DonutChart } from '@/components/charts'
import type { DonutChartData } from '@/components/charts/DonutChart'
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
  const { data: examList } = useExams({ is_published: true })
  const { data: subjectList } = useSubjects({ is_active: true })
  const subjectAnalysisQuery = useSubjectAnalysis(filters.subject ?? '', filters)
  const subjectAnalysis = filters.subject ? subjectAnalysisQuery.data : undefined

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
  const gradeDistributionData: DonutChartData[] = useMemo(() => {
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
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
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
                  Exam
                </label>
                <select
                  value={filters.exam_id || ''}
                  onChange={(e) => handleFilterChange('exam_id', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg"
                >
                  <option value="">All Exams</option>
                  {(examList?.results ?? []).map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.name}</option>
                  ))}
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
                  {(subjectList?.results ?? []).map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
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
                showLabels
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
        {/* Subject analysis (shown when a subject is selected) */}
        {filters.subject && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">
                Subject Analysis{subjectAnalysis?.subject_name ? `: ${subjectAnalysis.subject_name}` : ''}
              </h3>
              <p className="text-sm text-muted-foreground">Published results only</p>
            </div>
            {subjectAnalysisQuery.isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : subjectAnalysisQuery.isError ? (
              <div className="p-6 text-red-600 text-sm">Failed to load subject analysis.</div>
            ) : !subjectAnalysis || subjectAnalysis.total_students === 0 ? (
              <div className="p-6 text-muted-foreground text-sm">No published results for this subject.</div>
            ) : (
              <div className="p-6 space-y-6">
                <p className="text-sm">
                  {subjectAnalysis.total_exams} exam(s), {subjectAnalysis.total_students} results, overall average{' '}
                  <strong>{subjectAnalysis.overall_average}%</strong>
                </p>
                <div>
                  <h4 className="font-medium text-sm mb-2">Exam-wise trend</h4>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs text-gray-500">
                      <tr><th className="px-3 py-2">Exam</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">Students</th><th className="px-3 py-2">Average %</th><th className="px-3 py-2">Highest</th><th className="px-3 py-2">Lowest</th><th className="px-3 py-2">Pass %</th></tr>
                    </thead>
                    <tbody>
                      {subjectAnalysis.exam_wise_trends.map((t, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-2">{t.exam_name}</td><td className="px-3 py-2">{t.exam_date || '-'}</td>
                          <td className="px-3 py-2">{t.total_students}</td><td className="px-3 py-2">{t.average_percentage}</td>
                          <td className="px-3 py-2">{t.highest_marks}</td><td className="px-3 py-2">{t.lowest_marks}</td>
                          <td className="px-3 py-2">{t.pass_percentage}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-sm mb-2">Top performers</h4>
                    {subjectAnalysis.top_performers.length === 0 ? (
                      <p className="text-sm text-muted-foreground">None averaging 50% or more.</p>
                    ) : (
                      <ul className="text-sm space-y-1">
                        {subjectAnalysis.top_performers.map((p) => (
                          <li key={p.student_id} className="flex justify-between">
                            <span>{p.student_name} <span className="text-muted-foreground">({p.class_name})</span></span>
                            <span className="font-medium">{p.average_percentage}%</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h4 className="font-medium text-sm mb-2">Weak performers</h4>
                    {subjectAnalysis.weak_performers.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No students averaging below 50%.</p>
                    ) : (
                      <ul className="text-sm space-y-1">
                        {subjectAnalysis.weak_performers.map((p) => (
                          <li key={p.student_id} className="flex justify-between">
                            <span>{p.student_name} <span className="text-muted-foreground">({p.class_name})</span></span>
                            <span className={p.needs_attention ? 'font-medium text-red-600' : 'font-medium'}>{p.average_percentage}%</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-sm mb-2">By class grade</h4>
                    <ul className="text-sm space-y-1">
                      {subjectAnalysis.grade_wise_performance.map((g) => (
                        <li key={g.grade_name} className="flex justify-between">
                          <span>{g.grade_name} ({g.student_count} students)</span>
                          <span>{g.average_percentage}% avg, {g.pass_percentage}% pass</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm mb-2">Letter grades</h4>
                    <ul className="text-sm space-y-1">
                      {subjectAnalysis.grade_distribution.map((g) => (
                        <li key={g.grade} className="flex justify-between">
                          <span>{g.grade}</span><span>{g.count} ({g.percentage}%)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
