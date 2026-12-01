import { createFileRoute } from '@tanstack/react-router'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { PdfDownloadButton } from '../../components/ui/PdfDownloadButton'
import { useChildAcademics, useChildDocuments } from '../../hooks/useParentDashboard'

export const Route = createFileRoute('/parent/child/$childId/academics')({
  component: ChildAcademics,
})

function ChildAcademics() {
  const { childId } = Route.useParams()
  const { data, isLoading, isError, refetch } = useChildAcademics(childId)
  const { data: docs } = useChildDocuments(childId)
  return (
    <ChildSubPage childId={childId} title="Academics" isLoading={isLoading} isError={isError} onRetry={refetch}>
      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ['Average', `${data.overall.average_percentage}%`],
              ['Highest', `${data.overall.highest_percentage}%`],
              ['Lowest', `${data.overall.lowest_percentage}%`],
              ['Exams', data.overall.total_exams],
            ].map(([label, value]) => (
              <Card key={label as string}>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{value}</div>
                  <div className="text-sm text-muted-foreground">{label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader><CardTitle>By subject</CardTitle></CardHeader>
            <CardContent>
              {data.subject_performance.length === 0 ? (
                <p className="text-sm text-muted-foreground">No published results yet.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.subject_performance.map((s) => (
                    <li key={s.subject_id} className="flex justify-between py-2">
                      <span>{s.subject_name}</span>
                      <span>avg {s.average}% ({s.exams_taken} exams)</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Exam results</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              {data.exam_results.length === 0 ? (
                <p className="text-sm text-muted-foreground">No published results yet.</p>
              ) : (
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      {['Exam', 'Subject', 'Date', 'Marks', 'Grade'].map((h) => (
                        <th key={h} className="border p-2 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.exam_results.map((r, i) => (
                      <tr key={`${r.exam_id}-${r.subject}-${i}`}>
                        <td className="border p-2">{r.exam_name}</td>
                        <td className="border p-2">{r.subject}</td>
                        <td className="border p-2">{r.date ?? '-'}</td>
                        <td className="border p-2">
                          {r.is_absent ? 'Absent' : `${r.marks_obtained ?? '-'} / ${r.max_marks}`}
                        </td>
                        <td className="border p-2">{r.grade ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
          {docs && docs.report_cards.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Report cards</CardTitle></CardHeader>
              <CardContent>
                <ul className="divide-y text-sm">
                  {docs.report_cards.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                      <span>{r.term}{r.academic_year ? ` (${r.academic_year})` : ''}</span>
                      <PdfDownloadButton path={r.download_path} filename={`report_card_${r.term}.pdf`} label="Report card (PDF)" />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </ChildSubPage>
  )
}
