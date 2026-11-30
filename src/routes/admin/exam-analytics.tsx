/**
 * Exam Analytics Route
 * Comprehensive analytics dashboard for exam performance
 */

import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { BarChart3, TrendingUp, Users, AlertCircle } from 'lucide-react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PageHeader, StatsCard, StatsGrid } from '../../components/shared'
import {
  ClassAnalyticsCard,
  ExamComparisonChart,
  ToppersList,
  AtRiskStudents,
  GradeDistributionChart,
} from '../../components/admin/exams'
import { useExamTypes, useClassAnalytics } from '../../hooks/useExams'
import { useAcademicYears, useSections } from '../../hooks/useAcademics'

interface ExamAnalyticsSearchParams {
  class_id?: string
  exam_type_id?: string
  academic_year_id?: string
}

export const Route = createFileRoute('/admin/exam-analytics')({
  component: ExamAnalytics,
  validateSearch: (search: Record<string, unknown>): ExamAnalyticsSearchParams => {
    return {
      class_id: typeof search.class_id === 'string' ? search.class_id : undefined,
      exam_type_id: typeof search.exam_type_id === 'string' ? search.exam_type_id : undefined,
      academic_year_id:
        typeof search.academic_year_id === 'string' ? search.academic_year_id : undefined,
    }
  },
})

function ExamAnalytics() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  // State for filters
  const [selectedClassId, setSelectedClassId] = useState(search.class_id || '')
  const [selectedExamTypeId, setSelectedExamTypeId] = useState(search.exam_type_id || '')
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState(
    search.academic_year_id || ''
  )
  const [threshold, setThreshold] = useState(40)

  // Data queries
  const { data: academicYearsData } = useAcademicYears()
  const { data: sectionsData } = useSections()
  const { data: examTypes = [] } = useExamTypes()

  const academicYears = academicYearsData?.results || []
  const sections = sectionsData?.results || []

  // Get current academic year if none selected
  const currentAcademicYear = academicYears.find((year) => year.is_current)
  const academicYearId = selectedAcademicYearId || currentAcademicYear?.id || ''

  // Get class analytics if class is selected
  const { data: classAnalytics } = useClassAnalytics(
    selectedClassId,
    selectedExamTypeId || undefined,
    academicYearId || undefined
  )

  const selectedSection = sections.find((s) => s.id === selectedClassId)

  // For comparison chart, we need at least 2 exam types
  const selectedExamTypeIdsForComparison = examTypes
    .filter((et) => et.is_active)
    .slice(0, 3)
    .map((et) => et.id)

  const handleFilterChange = (key: string, value: string) => {
    switch (key) {
      case 'class_id':
        setSelectedClassId(value)
        break
      case 'exam_type_id':
        setSelectedExamTypeId(value)
        break
      case 'academic_year_id':
        setSelectedAcademicYearId(value)
        break
    }

    navigate({
      search: (prev) => ({ ...prev, [key]: value || undefined }),
    })
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Exam Analytics Dashboard"
          description="Comprehensive performance insights and trends"
          icon={BarChart3}
        />

        {/* Filters */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Filters</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Academic Year */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Academic Year
              </label>
              <select
                value={selectedAcademicYearId}
                onChange={(e) => handleFilterChange('academic_year_id', e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Current Year</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current && '(Current)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Class */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Class/Section
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => handleFilterChange('class_id', e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Class</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Exam Type */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Exam Type
              </label>
              <select
                value={selectedExamTypeId}
                onChange={(e) => handleFilterChange('exam_type_id', e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All Exam Types</option>
                {examTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Threshold for At-Risk */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                At-Risk Threshold (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Quick Stats - Only show if class is selected */}
        {selectedClassId && classAnalytics && (
          <StatsGrid>
            <StatsCard
              label="Total Students"
              value={classAnalytics.total_students}
              icon={Users}
            />
            <StatsCard
              label="Pass Rate"
              value={`${classAnalytics.pass_rate.toFixed(1)}%`}
              icon={TrendingUp}
              iconBgColor="bg-green-100"
              iconColor="text-green-600"
            />
            <StatsCard
              label="Average Score"
              value={`${classAnalytics.average_percentage.toFixed(1)}%`}
              icon={BarChart3}
              iconBgColor="bg-blue-100"
              iconColor="text-blue-600"
            />
            <StatsCard
              label="Failed Students"
              value={classAnalytics.fail_count}
              icon={AlertCircle}
              iconBgColor="bg-red-100"
              iconColor="text-red-600"
            />
          </StatsGrid>
        )}

        {selectedClassId ? (
          <>
            {/* Main Analytics Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Class Analytics Card */}
              <ClassAnalyticsCard
                classId={selectedClassId}
                examTypeId={selectedExamTypeId || undefined}
                academicYearId={academicYearId || undefined}
                className={selectedSection?.full_name || 'Selected Class'}
              />

              {/* Grade Distribution */}
              {classAnalytics?.grade_distribution && (
                <div className="bg-white rounded-xl border border-border p-6">
                  <GradeDistributionChart
                    data={classAnalytics.grade_distribution}
                    title="Grade Distribution"
                    height={400}
                  />
                </div>
              )}
            </div>

            {/* Exam Comparison Chart - Only if academic year is selected */}
            {academicYearId && selectedExamTypeIdsForComparison.length >= 2 && (
              <ExamComparisonChart
                classId={selectedClassId}
                examTypeIds={selectedExamTypeIdsForComparison}
                academicYearId={academicYearId}
                className={selectedSection?.full_name || 'Selected Class'}
              />
            )}

            {/* Top Performers and At-Risk Students */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Top Performers */}
              {classAnalytics?.top_performers && classAnalytics.top_performers.length > 0 && (
                <ToppersList
                  toppers={classAnalytics.top_performers}
                  title="Top Performers"
                  maxDisplay={10}
                />
              )}

              {/* At-Risk Students */}
              <AtRiskStudents
                classId={selectedClassId}
                threshold={threshold}
                academicYearId={academicYearId || undefined}
                className={selectedSection?.full_name || 'Selected Class'}
              />
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-xl border border-border p-12">
            <div className="text-center">
              <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Select a Class to View Analytics
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Choose a class from the filters above to view comprehensive performance analytics,
                grade distributions, and identify at-risk students.
              </p>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
