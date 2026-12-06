/**
 * Student Grades Page
 * Published results only, from GET /academics/student-portal/grades/ (no sample data).
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { PortalSkeleton, PortalError } from '../../components/student/PortalStates'
import { formatDate } from '../../lib/studentPortalFormat'
import { useStudentGrades } from '../../hooks/useStudentPortal'
import { Award, FileSpreadsheet, TrendingUp } from 'lucide-react'

export const Route = createFileRoute('/student/grades')({
  component: StudentGrades,
})

export function StudentGrades() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useStudentGrades(page)

  if (isLoading) {
    return (
      <StudentLayout>
        <PortalSkeleton />
      </StudentLayout>
    )
  }
  if (isError || !data) {
    return (
      <StudentLayout>
        <PortalError what="your grades" onRetry={() => refetch()} />
      </StudentLayout>
    )
  }

  const lastPage = Math.max(1, Math.ceil(data.count / data.page_size))

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Grades</h1>
          <p className="text-muted-foreground">Results published by your school</p>
        </div>

        {data.count === 0 ? (
          <div className="bg-white rounded-lg border border-border p-10 text-center">
            <FileSpreadsheet className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No results published yet</p>
            <p className="text-sm text-muted-foreground mt-1">Your marks will appear here once your teachers publish them.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg border border-border p-5">
                <TrendingUp className="w-5 h-5 text-emerald-600 mb-2" />
                <p className="text-2xl font-bold text-foreground">{data.overall_average === null ? '--' : `${data.overall_average}%`}</p>
                <p className="text-sm text-muted-foreground">Overall average</p>
              </div>
              <div className="md:col-span-2 bg-white rounded-lg border border-border p-5">
                <h2 className="text-sm font-semibold text-foreground mb-3">Average by subject</h2>
                <div className="space-y-2">
                  {data.subject_averages.map((s) => (
                    <div key={s.subject}>
                      <div className="flex justify-between text-sm">
                        <span>{s.subject}</span>
                        <span className="font-medium">{s.average}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, s.average)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {data.exams.map((exam) => (
              <div key={`${exam.exam_type.id}-${exam.academic_year}`} className="bg-white rounded-lg border border-border">
                <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">{exam.exam_type.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {exam.academic_year}
                      {exam.exam_date ? ` | ${formatDate(exam.exam_date)}` : ''}
                    </p>
                  </div>
                  {exam.result && (
                    <div className="flex items-center gap-3 text-sm">
                      {exam.result.percentage !== null && <span className="font-semibold">{exam.result.percentage}%</span>}
                      {exam.result.grade && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Grade {exam.result.grade}</span>}
                      {exam.result.rank !== null && (
                        <span className="flex items-center gap-1 text-amber-600"><Award className="w-4 h-4" />Rank {exam.result.rank}</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground border-b border-border">
                        <th className="px-5 py-2 font-medium">Subject</th>
                        <th className="px-5 py-2 font-medium">Marks</th>
                        <th className="px-5 py-2 font-medium">%</th>
                        <th className="px-5 py-2 font-medium">Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exam.subjects.map((s) => (
                        <tr key={s.exam_id} className="border-b border-border last:border-0">
                          <td className="px-5 py-3 font-medium">{s.subject}</td>
                          <td className="px-5 py-3">{s.is_absent ? 'Absent' : `${s.marks_obtained}/${s.max_marks}`}</td>
                          <td className="px-5 py-3">{s.percentage === null ? '--' : `${s.percentage}%`}</td>
                          <td className="px-5 py-3">{s.grade || '--'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {lastPage > 1 && (
              <div className="flex items-center justify-center gap-3">
                <button type="button" className="px-3 py-2 rounded border border-border disabled:opacity-50" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span className="text-sm text-muted-foreground">Page {page} of {lastPage}</span>
                <button type="button" className="px-3 py-2 rounded border border-border disabled:opacity-50" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </StudentLayout>
  )
}
