/**
 * Parent Results Route
 * Dashboard for parents to view their children's exam results
 */

import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { GraduationCap, TrendingUp, Award, Download, Loader2 } from 'lucide-react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { PageHeader, StatsCard, StatsGrid } from '../../components/shared'
import {
  ChildResultsCard,
  PerformanceTrendChart,
  ReportCardDownload,
} from '../../components/parent'
import { useMyChildrenResults, useStudentReportCard } from '../../hooks/useExams'
import { useAcademicYears } from '../../hooks/useAcademics'

interface ResultsSearchParams {
  academic_year_id?: string
  selected_child?: string
}

export const Route = createFileRoute('/parent/results')({
  component: ParentResults,
  validateSearch: (search: Record<string, unknown>): ResultsSearchParams => {
    return {
      academic_year_id:
        typeof search.academic_year_id === 'string' ? search.academic_year_id : undefined,
      selected_child: typeof search.selected_child === 'string' ? search.selected_child : undefined,
    }
  },
})

function ParentResults() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  // State
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState(
    search.academic_year_id || ''
  )
  const [selectedChildId, setSelectedChildId] = useState(search.selected_child || '')

  // Data queries
  const { data: academicYearsData } = useAcademicYears()
  const academicYears = academicYearsData?.results || []
  const currentAcademicYear = academicYears.find((year) => year.is_current)
  const academicYearId = selectedAcademicYearId || currentAcademicYear?.id || ''

  const { data: childrenResults = [], isLoading: isLoadingChildren } =
    useMyChildrenResults(academicYearId)

  // Auto-select first child if none selected
  const childId = selectedChildId || childrenResults[0]?.student_id || ''

  const { data: reportCard, isLoading: isLoadingReportCard } = useStudentReportCard(
    childId,
    academicYearId
  )

  const selectedChild = childrenResults.find((child) => child.student_id === childId)

  const handleAcademicYearChange = (yearId: string) => {
    setSelectedAcademicYearId(yearId)
    navigate({
      search: (prev) => ({ ...prev, academic_year_id: yearId || undefined }),
    })
  }

  const handleChildChange = (studentId: string) => {
    setSelectedChildId(studentId)
    navigate({
      search: (prev) => ({ ...prev, selected_child: studentId || undefined }),
    })
  }

  const isLoading = isLoadingChildren || isLoadingReportCard

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Exam Results"
          description="View your children's academic performance and download report cards"
        />

        {/* Filters */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Select Child & Year</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Academic Year */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Academic Year
              </label>
              <select
                value={selectedAcademicYearId}
                onChange={(e) => handleAcademicYearChange(e.target.value)}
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

            {/* Child Selection */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Select Child
              </label>
              <select
                value={selectedChildId}
                onChange={(e) => handleChildChange(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                disabled={childrenResults.length === 0}
              >
                {childrenResults.length === 0 ? (
                  <option value="">No children found</option>
                ) : (
                  childrenResults.map((child) => (
                    <option key={child.student_id} value={child.student_id}>
                      {child.student_name} - {child.class_name} (Roll: {child.roll_number})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12 bg-white rounded-xl border border-border">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : childrenResults.length === 0 ? (
          <div className="bg-white rounded-xl border border-border p-12">
            <div className="text-center">
              <GraduationCap className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Results Available</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                No exam results found for the selected academic year. Please check back later.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Quick Stats */}
            {selectedChild && (
              <StatsGrid>
                <StatsCard
                  label="Overall Percentage"
                  value={`${selectedChild.overall_percentage.toFixed(1)}%`}
                  icon={Award}
                />
                <StatsCard
                  label="Overall Grade"
                  value={selectedChild.overall_grade || 'N/A'}
                  icon={GraduationCap}
                  iconBgColor="bg-purple-100"
                  iconColor="text-purple-600"
                />
                <StatsCard
                  label="Total Exams"
                  value={selectedChild.total_exams}
                  icon={TrendingUp}
                  iconBgColor="bg-blue-100"
                  iconColor="text-blue-600"
                />
                <StatsCard
                  label="Completed"
                  value={`${selectedChild.completed_exams}/${selectedChild.total_exams}`}
                  icon={Download}
                  iconBgColor="bg-green-100"
                  iconColor="text-green-600"
                />
              </StatsGrid>
            )}

            {/* Download Report Card */}
            {selectedChild && (
              <ReportCardDownload
                studentId={selectedChild.student_id}
                studentName={selectedChild.student_name}
                academicYearId={academicYearId}
                variant="card"
                showPreview={true}
              />
            )}

            {/* Results Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Child Results Card */}
              {reportCard && selectedChild && (
                <ChildResultsCard
                  studentName={reportCard.student_name}
                  rollNumber={reportCard.roll_number}
                  className={reportCard.class_name}
                  results={reportCard.results}
                  overallPercentage={reportCard.overall_percentage}
                  overallGrade={reportCard.overall_grade}
                />
              )}

              {/* Performance Trend Chart */}
              {selectedChild && (
                <PerformanceTrendChart
                  studentId={selectedChild.student_id}
                  studentName={selectedChild.student_name}
                  academicYearId={academicYearId}
                />
              )}
            </div>

            {/* All Children Summary */}
            {childrenResults.length > 1 && (
              <div className="bg-white rounded-xl border border-border overflow-hidden">
                <div className="p-6 border-b border-border bg-muted/30">
                  <h3 className="text-lg font-semibold text-foreground">All Children Summary</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/30 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold">Name</th>
                        <th className="px-4 py-3 text-center font-semibold">Class</th>
                        <th className="px-4 py-3 text-center font-semibold">Roll No</th>
                        <th className="px-4 py-3 text-center font-semibold">Overall %</th>
                        <th className="px-4 py-3 text-center font-semibold">Grade</th>
                        <th className="px-4 py-3 text-center font-semibold">Exams</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {childrenResults.map((child) => (
                        <tr
                          key={child.student_id}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3 font-medium">{child.student_name}</td>
                          <td className="px-4 py-3 text-center">{child.class_name}</td>
                          <td className="px-4 py-3 text-center">{child.roll_number}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="font-semibold text-primary">
                              {child.overall_percentage.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="font-semibold">{child.overall_grade || 'N/A'}</span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {child.completed_exams}/{child.total_exams}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleChildChange(child.student_id)}
                              className="text-sm text-primary hover:underline"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ParentLayout>
  )
}
