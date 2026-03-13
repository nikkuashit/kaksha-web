/**
 * Student Grades Page
 * View personal grades and academic performance with rich visualizations
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  DonutChart,
  BarChart,
  LineChart,
  RadarChart,
  GaugeChart,
} from '../../components/charts'
import {
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Award,
  BookOpen,
  ChevronDown,
  Target,
  BarChart3,
  PieChart,
  Activity,
} from 'lucide-react'

export const Route = createFileRoute('/student/grades')({
  component: StudentGrades,
})

function StudentGrades() {
  const [selectedTerm, setSelectedTerm] = useState('term2')
  const [selectedView, setSelectedView] = useState<'overview' | 'detailed' | 'analytics'>('overview')

  // Mock grades data
  const overallStats = {
    cgpa: 8.5,
    rank: 5,
    totalStudents: 45,
    percentage: 85,
    trend: 'up' as const,
  }

  const subjectGrades = [
    { subject: 'Mathematics', score: 88, grade: 'A', maxScore: 100, teacher: 'Mrs. Sharma', color: '#10b981' },
    { subject: 'Science', score: 92, grade: 'A+', maxScore: 100, teacher: 'Dr. Patel', color: '#3b82f6' },
    { subject: 'English', score: 78, grade: 'B+', maxScore: 100, teacher: 'Mr. Verma', color: '#f59e0b' },
    { subject: 'Hindi', score: 85, grade: 'A', maxScore: 100, teacher: 'Mrs. Gupta', color: '#8b5cf6' },
    { subject: 'Social Studies', score: 82, grade: 'A', maxScore: 100, teacher: 'Mr. Singh', color: '#06b6d4' },
    { subject: 'Computer Science', score: 95, grade: 'A+', maxScore: 100, teacher: 'Ms. Rao', color: '#ec4899' },
  ]

  const recentAssessments = [
    { subject: 'Mathematics', type: 'Unit Test 1', score: '22/25', date: 'March 10', grade: 'A' },
    { subject: 'Science', type: 'Lab Practical', score: '18/20', date: 'March 8', grade: 'A' },
    { subject: 'English', type: 'Essay Writing', score: '15/20', date: 'March 5', grade: 'B+' },
    { subject: 'Hindi', type: 'Quiz', score: '9/10', date: 'March 3', grade: 'A+' },
    { subject: 'Computer Science', type: 'Project', score: '48/50', date: 'March 1', grade: 'A+' },
  ]

  const termHistory = [
    { term: 'Term 1 (2023-24)', percentage: 82, rank: 7, cgpa: 8.2 },
    { term: 'Term 2 (2022-23)', percentage: 80, rank: 8, cgpa: 8.0 },
    { term: 'Term 1 (2022-23)', percentage: 78, rank: 10, cgpa: 7.8 },
  ]

  // Calculate subject contribution for donut chart
  const subjectContribution = useMemo(() => {
    const total = subjectGrades.reduce((sum, s) => sum + s.score, 0)
    return subjectGrades.map((s) => ({
      label: s.subject,
      value: s.score,
      color: s.color,
    }))
  }, [])

  // Bar chart data
  const barChartData = useMemo(() =>
    subjectGrades.map((s) => ({
      label: s.subject.split(' ')[0], // Shortened label
      value: s.score,
      color: s.color,
    })),
  [])

  // Line chart data for progress over time
  const progressData = useMemo(() => ([
    {
      name: 'Percentage',
      color: '#10b981',
      data: [
        { label: 'T1 22-23', value: 78 },
        { label: 'T2 22-23', value: 80 },
        { label: 'T1 23-24', value: 82 },
        { label: 'T2 23-24', value: 85 },
      ],
    },
  ]), [])

  // Radar chart data for subject strengths
  const radarData = useMemo(() =>
    subjectGrades.map((s) => ({
      label: s.subject.split(' ')[0],
      value: s.score,
      fullMark: 100,
    })),
  [])

  // Subject-wise progress (multiple lines)
  const subjectProgressData = useMemo(() => ([
    {
      name: 'Math',
      color: '#10b981',
      data: [
        { label: 'T1 22-23', value: 82 },
        { label: 'T2 22-23', value: 85 },
        { label: 'T1 23-24', value: 86 },
        { label: 'T2 23-24', value: 88 },
      ],
    },
    {
      name: 'Science',
      color: '#3b82f6',
      data: [
        { label: 'T1 22-23', value: 88 },
        { label: 'T2 22-23', value: 89 },
        { label: 'T1 23-24', value: 90 },
        { label: 'T2 23-24', value: 92 },
      ],
    },
    {
      name: 'English',
      color: '#f59e0b',
      data: [
        { label: 'T1 22-23', value: 72 },
        { label: 'T2 22-23', value: 74 },
        { label: 'T1 23-24', value: 76 },
        { label: 'T2 23-24', value: 78 },
      ],
    },
  ]), [])

  const getGradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-emerald-600 bg-emerald-100'
    if (grade.startsWith('B')) return 'text-blue-600 bg-blue-100'
    if (grade.startsWith('C')) return 'text-amber-600 bg-amber-100'
    return 'text-red-600 bg-red-100'
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Grades</h1>
            <p className="text-muted-foreground mt-1">View your academic performance and progress</p>
          </div>
          <div className="flex items-center gap-3">
            {/* View Selector */}
            <div className="flex rounded-lg border border-border overflow-hidden">
              {[
                { id: 'overview', label: 'Overview', icon: PieChart },
                { id: 'detailed', label: 'Detailed', icon: BarChart3 },
                { id: 'analytics', label: 'Analytics', icon: Activity },
              ].map((view) => (
                <button
                  key={view.id}
                  onClick={() => setSelectedView(view.id as typeof selectedView)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                    selectedView === view.id
                      ? 'bg-primary text-white'
                      : 'bg-white text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <view.icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{view.label}</span>
                </button>
              ))}
            </div>

            {/* Term Selector */}
            <div className="relative">
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="appearance-none bg-white border border-border rounded-lg px-4 py-2 pr-10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="term2">Term 2 (2023-24)</option>
                <option value="term1">Term 1 (2023-24)</option>
                <option value="annual2023">Annual (2022-23)</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              </div>
              {overallStats.trend === 'up' ? (
                <TrendingUp className="w-5 h-5 text-emerald-500" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{overallStats.percentage}%</p>
            <p className="text-sm text-muted-foreground">Overall Percentage</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Award className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{overallStats.cgpa}</p>
            <p className="text-sm text-muted-foreground">CGPA (out of 10)</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-amber-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">#{overallStats.rank}</p>
            <p className="text-sm text-muted-foreground">Class Rank (of {overallStats.totalStudents})</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{subjectGrades.length}</p>
            <p className="text-sm text-muted-foreground">Subjects</p>
          </div>
        </div>

        {/* Overview View */}
        {selectedView === 'overview' && (
          <>
            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Subject Contribution Donut */}
              <div className="bg-white rounded-lg border border-border p-5">
                <h3 className="text-lg font-semibold text-foreground mb-4">Subject Contribution</h3>
                <div className="flex justify-center">
                  <DonutChart
                    data={subjectContribution}
                    width={300}
                    height={280}
                    centerValue={`${overallStats.percentage}%`}
                    centerLabel="Overall"
                    showLegend={true}
                    legendPosition="bottom"
                  />
                </div>
              </div>

              {/* Overall Performance Gauge */}
              <div className="bg-white rounded-lg border border-border p-5">
                <h3 className="text-lg font-semibold text-foreground mb-4">Performance Score</h3>
                <div className="flex justify-center items-center h-[250px]">
                  <GaugeChart
                    value={overallStats.percentage}
                    width={250}
                    height={160}
                    label="Overall Performance"
                    colorScheme="grade"
                  />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Best Subject</p>
                    <p className="font-semibold text-foreground">Computer Science</p>
                    <p className="text-emerald-600 font-bold">95%</p>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Needs Improvement</p>
                    <p className="font-semibold text-foreground">English</p>
                    <p className="text-amber-600 font-bold">78%</p>
                  </div>
                </div>
              </div>

              {/* Subject Strength Radar */}
              <div className="bg-white rounded-lg border border-border p-5">
                <h3 className="text-lg font-semibold text-foreground mb-4">Subject Strengths</h3>
                <div className="flex justify-center">
                  <RadarChart
                    data={radarData}
                    width={280}
                    height={280}
                    color="#10b981"
                    showLabels={true}
                    showValues={false}
                  />
                </div>
              </div>
            </div>

            {/* Progress Over Time */}
            <div className="bg-white rounded-lg border border-border p-5">
              <h3 className="text-lg font-semibold text-foreground mb-4">Progress Over Time</h3>
              <div className="h-[300px]">
                <LineChart
                  series={progressData}
                  width={1000}
                  height={280}
                  showArea={true}
                  showDots={true}
                  showGrid={true}
                  showLegend={false}
                  yAxisLabel="Percentage"
                  minValue={70}
                  maxValue={100}
                />
              </div>
            </div>
          </>
        )}

        {/* Detailed View */}
        {selectedView === 'detailed' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Subject-wise Grades */}
            <div className="lg:col-span-2 bg-white rounded-lg border border-border">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Subject-wise Performance</h2>
              </div>
              <div className="p-5">
                <BarChart
                  data={subjectGrades.map((s) => ({
                    label: s.subject,
                    value: s.score,
                    color: s.color,
                  }))}
                  width={600}
                  height={320}
                  horizontal={true}
                  showValues={true}
                  showGrid={true}
                  maxValue={100}
                  colorByValue={false}
                />
              </div>
            </div>

            {/* Term History */}
            <div className="bg-white rounded-lg border border-border">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Performance History</h2>
              </div>
              <div className="p-5">
                <div className="space-y-4">
                  {termHistory.map((term, index) => (
                    <div key={index} className="p-4 rounded-lg bg-muted/50">
                      <p className="font-medium text-foreground mb-2">{term.term}</p>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div>
                          <p className="text-lg font-bold text-foreground">{term.percentage}%</p>
                          <p className="text-xs text-muted-foreground">Percentage</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-foreground">{term.cgpa}</p>
                          <p className="text-xs text-muted-foreground">CGPA</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold text-foreground">#{term.rank}</p>
                          <p className="text-xs text-muted-foreground">Rank</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analytics View */}
        {selectedView === 'analytics' && (
          <>
            {/* Subject Comparison Bar Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg border border-border p-5">
                <h3 className="text-lg font-semibold text-foreground mb-4">Subject Comparison</h3>
                <BarChart
                  data={barChartData}
                  width={450}
                  height={300}
                  horizontal={true}
                  showValues={true}
                  showGrid={true}
                  maxValue={100}
                  colorByValue={true}
                />
              </div>

              <div className="bg-white rounded-lg border border-border p-5">
                <h3 className="text-lg font-semibold text-foreground mb-4">Score Distribution</h3>
                <BarChart
                  data={barChartData}
                  width={450}
                  height={300}
                  horizontal={false}
                  showValues={true}
                  showGrid={true}
                  maxValue={100}
                  colorByValue={true}
                />
              </div>
            </div>

            {/* Subject-wise Progress */}
            <div className="bg-white rounded-lg border border-border p-5">
              <h3 className="text-lg font-semibold text-foreground mb-4">Subject-wise Progress</h3>
              <LineChart
                series={subjectProgressData}
                width={1000}
                height={300}
                showArea={false}
                showDots={true}
                showGrid={true}
                showLegend={true}
                yAxisLabel="Score"
                minValue={60}
                maxValue={100}
              />
            </div>

            {/* Performance Insights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg border border-emerald-200 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-emerald-500 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="font-semibold text-emerald-900">Top Performer</h4>
                </div>
                <p className="text-emerald-800 text-sm mb-2">
                  Your Computer Science score (95%) is in the top 5% of your class!
                </p>
                <p className="text-emerald-600 text-xs">Keep up the excellent work!</p>
              </div>

              <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg border border-amber-200 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-amber-500 rounded-lg">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="font-semibold text-amber-900">Focus Area</h4>
                </div>
                <p className="text-amber-800 text-sm mb-2">
                  English (78%) has room for improvement. Consider extra practice.
                </p>
                <p className="text-amber-600 text-xs">Target: 85% by next term</p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-500 rounded-lg">
                    <Activity className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="font-semibold text-blue-900">Consistent Growth</h4>
                </div>
                <p className="text-blue-800 text-sm mb-2">
                  Your overall percentage improved by 3% from last term!
                </p>
                <p className="text-blue-600 text-xs">Rank improved from #7 to #5</p>
              </div>
            </div>
          </>
        )}

        {/* Recent Assessments (shown in all views) */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Recent Assessments</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Subject</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Assessment</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Score</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Grade</th>
                </tr>
              </thead>
              <tbody>
                {recentAssessments.map((assessment, index) => (
                  <tr key={index} className="border-b border-border last:border-0 hover:bg-muted/50">
                    <td className="px-5 py-4 font-medium text-foreground">{assessment.subject}</td>
                    <td className="px-5 py-4 text-muted-foreground">{assessment.type}</td>
                    <td className="px-5 py-4 text-muted-foreground">{assessment.date}</td>
                    <td className="px-5 py-4 font-medium text-foreground">{assessment.score}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getGradeColor(assessment.grade)}`}>
                        {assessment.grade}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
