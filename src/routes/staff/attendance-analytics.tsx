/**
 * Staff Attendance Analytics Page
 * Comprehensive attendance analytics with charts and reports
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useMemo } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  TrendingUp,
  Users,
  Calendar,
  AlertTriangle,
  Download,
  RefreshCw,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { useAttendanceAnalytics } from '../../hooks/useAttendance'
import { academicsService, type Section } from '../../services/api/academicsApi'
import { attendanceService } from '../../services/api/attendanceApi'

import { Group } from '@visx/group'
import { Bar, LinePath, Pie } from '@visx/shape'
import { scaleLinear, scaleBand } from '@visx/scale'
import { AxisBottom, AxisLeft } from '@visx/axis'
import { ParentSize } from '@visx/responsive'
import { localPoint } from '@visx/event'
import { useTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip'
import { curveMonotoneX } from '@visx/curve'

export const Route = createFileRoute('/staff/attendance-analytics')({
  component: AttendanceAnalytics,
})

// Chart colors
const COLORS = {
  present: '#10b981',
  absent: '#ef4444',
  late: '#f59e0b',
  excused: '#3b82f6',
  primary: '#059669',
  secondary: '#6b7280',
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

function AttendanceAnalytics() {
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'custom'>('week')
  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(true)

  const {
    daily,
    weekly,
    monthly,
    classWise,
    lowAttendance,
    loading,
    error,
    fetchDaily,
    fetchWeekly,
    fetchMonthly,
    fetchClassWise,
    fetchLowAttendance,
  } = useAttendanceAnalytics()

  // Fetch sections on mount
  useEffect(() => {
    const loadSections = async () => {
      try {
        setSectionsLoading(true)
        const response = await academicsService.getSections({ is_active: true })
        setSections(response.results)
      } catch (err) {
        console.error('Failed to load sections:', err)
      } finally {
        setSectionsLoading(false)
      }
    }
    loadSections()
  }, [])

  // Fetch analytics data
  useEffect(() => {
    const sectionId = selectedSectionId || undefined
    fetchDaily(undefined, sectionId)
    fetchWeekly(undefined, sectionId)
    fetchMonthly(undefined, undefined, sectionId)
    fetchClassWise()
    fetchLowAttendance({ class_id: sectionId })
  }, [selectedSectionId, fetchDaily, fetchWeekly, fetchMonthly, fetchClassWise, fetchLowAttendance])

  const handleExport = async () => {
    try {
      const blob = await attendanceService.exportCSV({
        class_id: selectedSectionId || undefined,
      })
      attendanceService.downloadCSV(blob)
    } catch (err) {
      console.error('Failed to export:', err)
    }
  }

  const handleRefresh = () => {
    const sectionId = selectedSectionId || undefined
    fetchDaily(undefined, sectionId)
    fetchWeekly(undefined, sectionId)
    fetchMonthly(undefined, undefined, sectionId)
    fetchClassWise()
    fetchLowAttendance({ class_id: sectionId })
  }

  // Summary stats
  const summaryStats = useMemo(() => {
    if (!daily) {
      return {
        totalStudents: 0,
        presentRate: 0,
        workingDays: 0,
        lowAttendanceCount: lowAttendance?.students?.length || 0,
      }
    }
    return {
      totalStudents: daily.total_students || 0,
      presentRate: daily.attendance_percentage || 0,
      workingDays: monthly?.working_days || 0,
      lowAttendanceCount: lowAttendance?.students?.length || 0,
    }
  }, [daily, monthly, lowAttendance])

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Attendance Analytics</h1>
            <p className="text-muted-foreground mt-1">
              View attendance trends and insights
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 border border-input text-foreground font-medium rounded-lg hover:bg-muted transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Filter by Section
              </label>
              <select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                disabled={sectionsLoading}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                <option value="">All Sections</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as 'week' | 'month' | 'custom')}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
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

        {!loading && !error && (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.totalStudents}</p>
                    <p className="text-sm text-muted-foreground">Total Students</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.presentRate.toFixed(1)}%</p>
                    <p className="text-sm text-muted-foreground">Today's Attendance</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Calendar className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.workingDays}</p>
                    <p className="text-sm text-muted-foreground">Working Days</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{summaryStats.lowAttendanceCount}</p>
                    <p className="text-sm text-muted-foreground">Low Attendance</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weekly Trend Line Chart */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Weekly Attendance Trend</h3>
                <div className="h-64">
                  <ParentSize>
                    {({ width, height }) => (
                      <WeeklyTrendChart
                        data={weekly?.daily_breakdown || []}
                        width={width}
                        height={height}
                      />
                    )}
                  </ParentSize>
                </div>
              </div>

              {/* Status Distribution Pie Chart */}
              <div className="bg-white rounded-lg border border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Today's Status Distribution</h3>
                <div className="h-64">
                  <ParentSize>
                    {({ width, height }) => (
                      <StatusPieChart
                        data={daily}
                        width={width}
                        height={height}
                      />
                    )}
                  </ParentSize>
                </div>
              </div>
            </div>

            {/* Class-wise Comparison Bar Chart */}
            <div className="bg-white rounded-lg border border-border p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Class-wise Attendance Comparison</h3>
              <div className="h-72">
                <ParentSize>
                  {({ width, height }) => (
                    <ClassComparisonChart
                      data={classWise?.classes || []}
                      width={width}
                      height={height}
                    />
                  )}
                </ParentSize>
              </div>
            </div>

            {/* Low Attendance Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="text-lg font-semibold text-foreground">Low Attendance Students</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Students with attendance below {lowAttendance?.threshold || 75}%
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Student</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Class</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Present Days</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Total Days</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-muted-foreground">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {lowAttendance?.students?.slice(0, 10).map((student, idx) => (
                      <tr key={idx} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-foreground">{student.student_name}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{student.class_name}</td>
                        <td className="px-4 py-3 text-sm text-center text-foreground">{student.total_days - student.absent_days}</td>
                        <td className="px-4 py-3 text-sm text-center text-foreground">{student.total_days}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-block px-2 py-1 text-sm font-medium rounded ${
                            student.attendance_percentage < 50
                              ? 'bg-red-100 text-red-600'
                              : student.attendance_percentage < 75
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-emerald-100 text-emerald-600'
                          }`}>
                            {student.attendance_percentage.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(!lowAttendance?.students || lowAttendance.students.length === 0) && (
                <div className="text-center py-8">
                  <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No students with low attendance</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </StaffLayout>
  )
}

// Weekly Trend Line Chart Component
interface WeeklyTrendChartProps {
  data: { date: string; percentage: number; total: number }[]
  width: number
  height: number
}

function WeeklyTrendChart({ data, width, height }: WeeklyTrendChartProps) {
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
  } = useTooltip<{ date: string; value: number }>()

  if (data.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data available
      </div>
    )
  }

  const xScale = scaleBand<string>({
    domain: data.map((d) => d.date),
    range: [0, innerWidth],
    padding: 0.3,
  })

  const yScale = scaleLinear<number>({
    domain: [0, 100],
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

        {/* Line */}
        <LinePath
          data={data}
          x={(d) => (xScale(d.date) || 0) + xScale.bandwidth() / 2}
          y={(d) => yScale(d.percentage)}
          stroke={COLORS.primary}
          strokeWidth={2}
          curve={curveMonotoneX}
        />

        {/* Data points */}
        {data.map((d, i) => (
          <circle
            key={i}
            cx={(xScale(d.date) || 0) + xScale.bandwidth() / 2}
            cy={yScale(d.percentage)}
            r={4}
            fill={COLORS.primary}
            stroke="white"
            strokeWidth={2}
            onMouseEnter={(event) => {
              const coords = localPoint(event)
              showTooltip({
                tooltipData: { date: d.date, value: d.percentage },
                tooltipLeft: coords?.x || 0,
                tooltipTop: coords?.y || 0,
              })
            }}
            onMouseLeave={hideTooltip}
            style={{ cursor: 'pointer' }}
          />
        ))}

        {/* X Axis */}
        <AxisBottom
          top={innerHeight}
          scale={xScale}
          tickFormat={(d) => {
            const date = new Date(d)
            return date.toLocaleDateString(intlLocale(), { weekday: 'short' })
          }}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickLabelProps={() => ({
            fill: '#6b7280',
            fontSize: 11,
            textAnchor: 'middle',
          })}
        />

        {/* Y Axis */}
        <AxisLeft
          scale={yScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickFormat={(v) => `${Number(v)}%`}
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
            <p className="font-medium">{tooltipData.date}</p>
            <p className="text-emerald-600">{tooltipData.value.toFixed(1)}% Present</p>
          </div>
        </TooltipWithBounds>
      )}
    </svg>
  )
}

// Status Pie Chart Component
interface StatusPieChartProps {
  data: {
    status_distribution?: Record<string, number>
  } | null
  width: number
  height: number
}

function StatusPieChart({ data, width, height }: StatusPieChartProps) {
  const radius = Math.min(width, height) / 2 - 40

  if (!data || radius <= 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data available
      </div>
    )
  }

  const dist = data.status_distribution || {}
  const pieData = [
    { label: 'Present', value: dist.present || 0, color: COLORS.present },
    { label: 'Absent', value: dist.absent || 0, color: COLORS.absent },
    { label: 'Late', value: dist.late || 0, color: COLORS.late },
    { label: 'Excused', value: dist.excused || 0, color: COLORS.excused },
  ].filter((d) => d.value > 0)

  const total = pieData.reduce((sum, d) => sum + d.value, 0)

  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No attendance recorded today
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center h-full">
      <svg width={width} height={height}>
        <Group top={height / 2} left={width / 2}>
          <Pie
            data={pieData}
            pieValue={(d) => d.value}
            outerRadius={radius}
            innerRadius={radius * 0.6}
            padAngle={0.02}
          >
            {(pie) =>
              pie.arcs.map((arc, i) => (
                <g key={i}>
                  <path d={pie.path(arc) || ''} fill={pieData[i].color} />
                </g>
              ))
            }
          </Pie>
          <text textAnchor="middle" dy="-0.3em" className="text-2xl font-bold fill-foreground">
            {total}
          </text>
          <text textAnchor="middle" dy="1.2em" className="text-sm fill-muted-foreground">
            Students
          </text>
        </Group>
      </svg>
      <div className="ml-4 space-y-2">
        {pieData.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: d.color }} />
            <span className="text-sm text-foreground">{d.label}: {d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Class Comparison Bar Chart Component
interface ClassComparisonChartProps {
  data: { class_name: string; attendance_percentage: number; total_records: number }[]
  width: number
  height: number
}

function ClassComparisonChart({ data, width, height }: ClassComparisonChartProps) {
  const margin = { top: 20, right: 20, bottom: 60, left: 50 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const {
    tooltipData,
    tooltipLeft,
    tooltipTop,
    tooltipOpen,
    showTooltip,
    hideTooltip,
  } = useTooltip<{ name: string; value: number; students: number }>()

  if (data.length === 0 || innerWidth <= 0 || innerHeight <= 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No class data available
      </div>
    )
  }

  const xScale = scaleBand<string>({
    domain: data.map((d) => d.class_name),
    range: [0, innerWidth],
    padding: 0.3,
  })

  const yScale = scaleLinear<number>({
    domain: [0, 100],
    range: [innerHeight, 0],
  })

  const getBarColor = (percentage: number) => {
    if (percentage >= 90) {return COLORS.present}
    if (percentage >= 75) {return '#3b82f6'}
    if (percentage >= 60) {return COLORS.late}
    return COLORS.absent
  }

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
          const barHeight = innerHeight - yScale(d.attendance_percentage)
          const barX = xScale(d.class_name) || 0
          const barY = yScale(d.attendance_percentage)

          return (
            <Bar
              key={d.class_name}
              x={barX}
              y={barY}
              width={barWidth}
              height={barHeight}
              fill={getBarColor(d.attendance_percentage)}
              rx={4}
              onMouseEnter={(event) => {
                const coords = localPoint(event)
                showTooltip({
                  tooltipData: {
                    name: d.class_name,
                    value: d.attendance_percentage,
                    students: d.total_records,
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

        {/* X Axis */}
        <AxisBottom
          top={innerHeight}
          scale={xScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickLabelProps={() => ({
            fill: '#6b7280',
            fontSize: 11,
            textAnchor: 'end',
            angle: -45,
            dx: '-0.5em',
            dy: '0.25em',
          })}
        />

        {/* Y Axis */}
        <AxisLeft
          scale={yScale}
          stroke="#9ca3af"
          tickStroke="#9ca3af"
          tickFormat={(v) => `${Number(v)}%`}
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
            <p className="font-medium">{tooltipData.name}</p>
            <p className="text-emerald-600">{tooltipData.value.toFixed(1)}% Attendance</p>
            <p className="text-muted-foreground">{tooltipData.students} students</p>
          </div>
        </TooltipWithBounds>
      )}
    </svg>
  )
}
