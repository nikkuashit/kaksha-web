import { createFileRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { PdfDownloadButton } from '../../components/ui/PdfDownloadButton'
import { useChildDocuments } from '../../hooks/useParentDashboard'
import { formatMoney } from '@/lib/format'

export const Route = createFileRoute('/parent/child/$childId/documents')({
  component: ChildDocuments,
})

function Group({ title, empty, isEmpty, children }: { title: string; empty: string; isEmpty: boolean; children: ReactNode }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        {isEmpty ? <p className="text-sm text-muted-foreground">{empty}</p> : <ul className="divide-y text-sm">{children}</ul>}
      </CardContent>
    </Card>
  )
}

function Row({ label, detail, children }: { label: string; detail?: string; children: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span>
        <span className="font-medium">{label}</span>
        {detail && <span className="block text-muted-foreground">{detail}</span>}
      </span>
      {children}
    </li>
  )
}

function ChildDocuments() {
  const { childId } = Route.useParams()
  const { data, isLoading, isError, refetch } = useChildDocuments(childId)
  return (
    <ChildSubPage childId={childId} title="Documents" isLoading={isLoading} isError={isError} onRetry={refetch}>
      {data && (
        <>
          <Group title="Report cards" empty="No published report cards yet." isEmpty={data.report_cards.length === 0}>
            {data.report_cards.map((r) => (
              <Row key={r.id} label={r.term} detail={r.academic_year ?? undefined}>
                <PdfDownloadButton path={r.download_path} filename={`report_card_${r.term}.pdf`} label="Download" />
              </Row>
            ))}
          </Group>
          <Group title="Certificates" empty="No certificates issued yet." isEmpty={data.certificates.length === 0}>
            {data.certificates.map((c) => (
              <Row key={c.id} label={c.title} detail={c.issued_date ?? undefined}>
                <PdfDownloadButton path={c.download_path} filename={`certificate_${c.id}.pdf`} label="Download" />
              </Row>
            ))}
          </Group>
          <Group title="ID card" empty="No ID card issued yet." isEmpty={!data.id_card}>
            {data.id_card && (
              <Row label={data.id_card.card_number} detail={data.id_card.status.replace(/_/g, ' ')}>
                <PdfDownloadButton path={data.id_card.download_path} filename="id_card.pdf" label="Download" />
              </Row>
            )}
          </Group>
          <Group title="Fee receipts" empty="No payments yet." isEmpty={data.receipts.length === 0}>
            {data.receipts.map((r) => (
              <Row key={r.payment_id} label={r.receipt_number} detail={`${r.payment_date} - ${formatMoney(Number(r.amount))}`}>
                <PdfDownloadButton path={r.download_path} filename={`receipt_${r.receipt_number}.pdf`} label="Receipt (PDF)" />
              </Row>
            ))}
          </Group>
        </>
      )}
    </ChildSubPage>
  )
}
