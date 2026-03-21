/**
 * Staff Grades Analytics Page
 * Comprehensive grades analytics with charts and reports
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useMemo } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  BarChart3,
  TrendingUp,
  Users,
  Award,
  AlertTriangle,
  Download,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { useGradesAnalytics, useExamTypes } from '../../hooks/useGrades'
import { academicsService, type Section } from '../../services/api/academicsApi'

// visx imports
import { Group } from '@visx/group'
import { Bar } from '@visx/shape'
import { scaleLinear, scaleBand } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { ParentSize } from '@visx/responsive'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'

export const Route = createFileRoute('/staff/grades-analytics')({
  component: GradesAnalytics,
})

// Chart colors
const GRADE_COLORS: Record<string, string> = {
  'A+': '#059669',
  'A': '#10b981',
  'B+': '#3b82f6',
  'B': '#6366f1',
  'C': '#f59e0b',
  'D': '#f97316',
  'F': '#ef4444',
}

const tooltipStyles = {
  ...defaultStyles,
  backgroundColor: 'white',
  border: '1px solid #e5e7eb',
  color: '#374151',
  padding: '8px 12px',
  borderRadius: '6px',
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
}

function GradesAnalytics() {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [selectedExamType, setSelectedExamType] = useState<string>('')
  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(true)

  const { examTypes, loading: examTypesLoading } = useExamTypes()

  const {
    classPerformance,
    subjectComparison,
    gradeDistribution,
    loading,
    error,
    fetchClassPerformance,
    fetchSubjectComparison,
    fetchGradeDistribution,
  } = useGradesAnalytics()

  // Fetch sections on mount
  useEffect(() => {
    const loadSections = async () => {
      try {
        setSectionsLoading(true)
        const response = await academicsService.getSections({ is_active: true })
        setSections(response.results)
        if (response.results.length > 0) {
          setSelectedSectionId(response.results[0].id)
        }
      } catch (err) {
        console.error('Failed to load sections:', err)
      } finally {
        setSectionsLoading(false)
      }
    }
    loadSections()
  }, [])

  // Fetch analytics data when section changes
  useEffect(() => {
    if (selectedSectionId) {
      fetchClassPerformance(selectedSectionId, undefined, undefined, selectedExamType || undefined)
      fetchSubjectComparison(selectedSectionId, undefined, selectedExamType || undefined)
      fetchGradeDistribution(undefined, selectedSectionId)
    }
  }, [selectedSectionId, selectedExamType, fetchClassPerformance, fetchSubjectComparison, fetchGradeDistribution])

  const handleRefresh = () => {
    if (selectedSectionId) {
      fetchClassPerformance(selectedSectionId, undefined, undefined, selectedExamType || undefined)
      fetchSubjectComparison(selectedSectionId, undefined, selectedExamType || undefined)
      fetchGradeDistribution(undefined, selectedSectionId)
    }
  }

  // Summary stats
  const summaryStats = useMemo(() => {
    if (!classPerformance) {
      return {
        classAverage: 0,
        passRate: 0,
        topScore: 0,
        studentsNeedingHelp: 0,
      }
    }
    return {
      classAverage: classPerformance.average || 0,
      passRate: classPerformance.pass_percentage || 0,
      topScore: classPerformance.highest || 0,
      studentsNeedingHelp: classPerformance.total_students - classPerformance.students_appeared || 0,
    }
  }, [classPerformance])

  const isLoading = loading || sectionsLoading || examTypesLoading

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Grades Analytics</h1>
            <p className="text-muted-foreground mt-1">
              View grade trends and performance insights
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading || !selectedSectionId}
              className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Select Section
              </label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                disabled={sectionsLoading}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                <option value="">Select a section</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Exam Type
              </label>
              <select
                value={selectedExamType}
                onChange={(e) => setSelectedExamType(e.target.value)}
                disabled={examTypesLoading}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                <option value="">All Exam Types</option>
                {examTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* No Section Selected State */}
        {!selectedSectionId && !isLoading && (
          <div className="flex flex-col items-center justify-center py-12 bg-white rounded-lg border border-border">
            <BarChart3 className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">Select a section</h3>
            <p className="text-sm text-muted-foreground">
              Choose a section to view grade analytics
            </p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && selectedSectionId && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            <span className="ml-3 text-muted-foreground">Loading analytics...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">Failed to load analytics</h3>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        )}

        {!isLoading && !error && selectedSectionId && (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.classAverage.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">Class Average</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.passRate.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">Pass Rate</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Award className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.topScore}</p>
                    <p className="text-sm text-muted-foreground">Top Score</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.studentsNeedingHelp}</p>
                    <p className="text-sm text-muted-foreground">Need Attention</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Grade Distribution Chart */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Grade Distribution</h3>
                <div className="h-64">
                  <ParentSize>
                    {({ width, height }) => (
                      <GradeDistributionChart
                        data={gradeDistribution?.grades || []}
                        width={width}
                        height={height}
                      />
                    )}
                  </ParentSize>
                </div>
              </div>

              {/* Subject Comparison Chart */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Subject Comparison</h3>
                <div className="h-64">
                  <ParentSize>
                    {({ width, height }) => (
                      <SubjectComparisonChart
                        data={subjectComparison?.subjects || []}
                        width={width}
                        height={height}
                      />
                    )}
                  </ParentSize>
                </div>
              </div>
            </div>

            {/* Performance Summary Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="text-lg font-semibold text-foreground">Subject Performance Summary</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Subject</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Average</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Highest</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Lowest</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Students</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {subjectComparison?.subjects?.map((subject, idx) => (
                      <tr key={idx} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-foreground">{subject.subject_name}</td>
                        <td className="px-4 py-3 text-sm text-center">
                          <span className={`inline-block px-2 py-1 text-sm font-medium rounded ${
                            subject.average >= 75
                              ? 'bg-emerald-100 text-emerald-600'
                              : subject.average >= 50
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-red-100 text-red-600'
                          }`}>
                            {subject.average.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-center text-emerald-600 font-medium">
                          {subject.highest}
                        </td>
                        <td className="px-4 py-3 text-sm text-center text-red-600 font-medium">
                          {subject.lowest}
                        </td>
                        <td className="px-4 py-3 text-sm text-center">
                          <span className="inline-block px-2 py-1 text-sm font-medium rounded bg-gray-100 text-gray-600">
                            {subject.students_count} students
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(!subjectComparison?.subjects || subjectComparison.subjects.length === 0) && (
                <div className="text-center py-8">
                  <BarChart3 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No subject data available</p>
                </div>
              )}
            </div>

            {/* Class Performance Summary */}
            {classPerformance && (
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Class Performance</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-emerald-50 rounded-lg">
                    <p className="text-2xl font-bold text-emerald-600">{classPerformance.average.toFixed(1)}%</p>
                    <p className="text-xs text-emerald-700">Average</p>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{classPerformance.highest}</p>
                    <p className="text-xs text-blue-700">Highest</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <p className="text-2xl font-bold text-red-600">{classPerformance.lowest}</p>
                    <p className="text-xs text-red-700">Lowest</p>
                  </div>
                  <div className="text-center p-3 bg-purple-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{classPerformance.pass_percentage.toFixed(1)}%</p>
                    <p className="text-xs text-purple-700">Pass Rate</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </StaffLayout>
  )
}

// Grade Distribution Bar Chart
interface GradeDistributionChartProps {
  data: { grade: string; count: number; percentage: number }[]
  width: number
  height: number
}

function GradeDistributionChart({ data, width, height }: GradeDistributionChartProps) {
  const margin = { top: 20, right: 20, bottom: 40, left: 50 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const {
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
    showTooltip,
    hideTooltip,
  } = useTooltip<{ grade: string; count: number; percentage: number }>()

  if (data.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No grade data available
      </div>
    )
  }

  const xScale = scaleBand<string>({
    domain: data.map((d) => d.grade),
    range: [0, innerWidth],
    padding: 0.3,
  })

  const maxCount = Math.max(...data.map((d) => d.count))
  const yScale = scaleLinear<number>({
    domain: [0, maxCount],
    range: [innerHeight, 0],
  })

  return (
    <svg width={width} height={height}>
      <Group left={margin.left} top={margin.top}>
        {/* Grid lines */}
        {yScale.ticks(5).map((tick) => (
          <line
            key={tick}
            x1={0}
            x2={innerWidth}
            y1={yScale(tick)}
            y2={yScale(tick)}
            stroke="#e5e7eb"
            strokeDasharray="2,2"
          />
        ))}

        {/* Bars */}
        {data.map((d) => {
          const barWidth = xScale.bandwidth()
          const barHeight = innerHeight - yScale(d.count)
          const barX = xScale(d.grade) || 0
          const barY = yScale(d.count)
          const color = GRADE_COLORS[d.grade] || '#6b7280'

          return (
            <Bar
              key={d.grade}
              x={barX}
              y={barY}
              width={barWidth}
              height={barHeight}
              fill={color}
              rx={4}
              onMouseEnter={(event) => {
                const coords = localPoint(event)
                showTooltip({
                  tooltipData: d,
                  tooltipLeft: coords?.x || 0,
                  tooltipTop: coords?.y || 0,
                })
              }}
              onMouseLeave={hideTooltip}
              style={{ cursor: 'pointer' }}
            />
          )
        })}

        {/* X Axis */}
        <AxisBottom
          top={innerHeight}
          scale={xScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickLabelProps={() => ({
            fill: '#6b7280',
            fontSize: 12,
            textAnchor: 'middle',
            fontWeight: 600,
          })}
        />

        {/* Y Axis */}
        <AxisLeft
          scale={yScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickLabelProps={() => ({
            fill: '#6b7280',
            fontSize: 11,
            textAnchor: 'end',
            dy: '0.33em',
          })}
        />
      </Group>

      {tooltipOpen && tooltipData && (
        <TooltipWithBounds
          left={tooltipLeft}
          top={tooltipTop}
          style={tooltipStyles}
        >
          <div className="text-sm">
            <p className="font-medium">Grade {tooltipData.grade}</p>
            <p>{tooltipData.count} students ({tooltipData.percentage.toFixed(1)}%)</p>
          </div>
        </TooltipWithBounds>
      )}
    </svg>
  )
}

// Subject Comparison Horizontal Bar Chart
interface SubjectComparisonChartProps {
  data: { subject_name: string; average: number; highest: number; lowest: number; students_count: number }[]
  width: number
  height: number
}

function SubjectComparisonChart({ data, width, height }: SubjectComparisonChartProps) {
  const margin = { top: 20, right: 20, bottom: 40, left: 100 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const {
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
    showTooltip,
    hideTooltip,
  } = useTooltip<{ name: string; average: number; highest: number }>()

  if (data.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No subject data available
      </div>
    )
  }

  const yScale = scaleBand<string>({
    domain: data.map((d) => d.subject_name),
    range: [0, innerHeight],
    padding: 0.3,
  })

  const xScale = scaleLinear<number>({
    domain: [0, 100],
    range: [0, innerWidth],
  })

  const getBarColor = (percentage: number) => {
    if (percentage >= 75) {return '#10b981'}
    if (percentage >= 60) {return '#3b82f6'}
    if (percentage >= 50) {return '#f59e0b'}
    return '#ef4444'
  }

  return (
    <svg width={width} height={height}>
      <Group left={margin.left} top={margin.top}>
        {/* Grid lines */}
        {xScale.ticks(5).map((tick) => (
          <line
            key={tick}
            x1={xScale(tick)}
            x2={xScale(tick)}
            y1={0}
            y2={innerHeight}
            stroke="#e5e7eb"
            strokeDasharray="2,2"
          />
        ))}

        {/* Bars */}
        {data.map((d) => {
          const barHeight = yScale.bandwidth()
          const barWidth = xScale(d.average)
          const barY = yScale(d.subject_name) || 0

          return (
            <Bar
              key={d.subject_name}
              x={0}
              y={barY}
              width={barWidth}
              height={barHeight}
              fill={getBarColor(d.average)}
              rx={4}
              onMouseEnter={(event) => {
                const coords = localPoint(event)
                showTooltip({
                  tooltipData: {
                    name: d.subject_name,
                    average: d.average,
                    highest: d.highest,
                  },
                  tooltipLeft: coords?.x || 0,
                  tooltipTop: coords?.y || 0,
                })
              }}
              onMouseLeave={hideTooltip}
              style={{ cursor: 'pointer' }}
            />
          )
        })}

        {/* Y Axis (Subject names) */}
        <AxisLeft
          scale={yScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickLabelProps={() => ({
            fill: '#374151',
            fontSize: 11,
            textAnchor: 'end',
            dy: '0.33em',
          })}
        />

        {/* X Axis */}
        <AxisBottom
          top={innerHeight}
          scale={xScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickFormat={(v) => `${Number(v)}%`}
          tickLabelProps={() => ({
            fill: '#6b7280',
            fontSize: 11,
            textAnchor: 'middle',
          })}
        />
      </Group>

      {tooltipOpen && tooltipData && (
        <TooltipWithBounds
          left={tooltipLeft}
          top={tooltipTop}
          style={tooltipStyles}
        >
          <div className="text-sm">
            <p className="font-medium">{tooltipData.name}</p>
            <p className="text-emerald-600">Average: {tooltipData.average.toFixed(1)}%</p>
            <p className="text-blue-600">Highest: {tooltipData.highest}</p>
          </div>
        </TooltipWithBounds>
      )}
    </svg>
  )
}
