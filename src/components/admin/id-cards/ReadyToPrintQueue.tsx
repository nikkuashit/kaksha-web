/**
 * Queue of auto-issued ID cards waiting to be printed.
 * Select cards, download them as one PDF (marks them printed), or
 * reissue / revoke individual cards after confirmation.
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { IdCard, Loader2, Printer, RefreshCw, Ban } from 'lucide-react'
import { toast } from 'sonner'
import { idCardsService, type IDCard, type IDCardStatus } from '../../../services/api/idCardsApi'
import { useConfirm } from '../../ui/confirm-dialog'
import { EmptyState } from '../../ui/empty-state'
import { ErrorState } from '../../ui/error-state'
import { WatermarkOption } from '../../ui/WatermarkOption'
import { NO_WATERMARK, watermarkPayload, type WatermarkValue } from '../../../lib/watermark'

const STATUS_FILTERS: { value: IDCardStatus; label: string }[] = [
  { value: 'ready_to_print', label: 'Ready to print' },
  { value: 'printed', label: 'Printed' },
  { value: 'replaced', label: 'Replaced' },
  { value: 'revoked', label: 'Revoked' },
]

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export function ReadyToPrintQueue() {
  const queryClient = useQueryClient()
  const { confirm, dialog } = useConfirm()
  const [status, setStatus] = useState<IDCardStatus>('ready_to_print')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [watermark, setWatermark] = useState<WatermarkValue>(NO_WATERMARK)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['idCards', status, search],
    queryFn: () => idCardsService.listCards({ status, search: search || undefined }),
  })
  const cards: IDCard[] = data ?? []

  const refresh = () => {
    setSelected(new Set())
    queryClient.invalidateQueries({ queryKey: ['idCards'] })
  }

  const printMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      // A draft copy is a proof, so it never marks the cards as printed.
      const mark = watermarkPayload(watermark)
      const blob = mark ? await idCardsService.downloadCards(ids, false, mark) : await idCardsService.downloadCards(ids, true)
      downloadBlob(blob, 'IDCards.pdf')
      return Boolean(mark)
    },
    onSuccess: (draft) => {
      toast.success(draft ? 'Draft ID cards downloaded (not marked as printed)' : 'ID cards downloaded and marked as printed')
      refresh()
    },
    onError: () => toast.error('Failed to generate ID cards'),
  })

  const reissueMutation = useMutation({
    mutationFn: (id: string) => idCardsService.reissue(id),
    onSuccess: () => {
      toast.success('A new card is ready to print')
      refresh()
    },
    onError: () => toast.error('Failed to reissue card'),
  })

  const revokeMutation = useMutation({
    mutationFn: (id: string) => idCardsService.revoke(id),
    onSuccess: () => {
      toast.success('Card revoked')
      refresh()
    },
    onError: () => toast.error('Failed to revoke card'),
  })

  const isActive = status === 'ready_to_print' || status === 'printed'
  const allSelected = cards.length > 0 && cards.every((c) => selected.has(c.id))

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {next.delete(id)}
      else {next.add(id)}
      return next
    })
  }

  const handlePrintSelected = async () => {
    const ids = Array.from(selected)
    if (ids.length === 0) {return}
    const draft = watermark.enabled
    const ok = await confirm({
      title: `${draft ? 'Download a draft of' : 'Print'} ${ids.length} ID card${ids.length === 1 ? '' : 's'}?`,
      description: draft
        ? 'A stamped PDF will be downloaded. The cards will NOT be marked as printed.'
        : 'A PDF will be downloaded and these cards will be marked as printed.',
      confirmLabel: draft ? 'Download draft' : 'Download and mark printed',
    })
    if (ok) {printMutation.mutate(ids)}
  }

  const handleReissue = async (card: IDCard) => {
    const ok = await confirm({
      title: `Reissue card for ${card.student_name}?`,
      description: `Card ${card.card_number} will be marked as replaced and a new card number will be issued.`,
      confirmLabel: 'Reissue',
    })
    if (ok) {reissueMutation.mutate(card.id)}
  }

  const handleRevoke = async (card: IDCard) => {
    const ok = await confirm({
      title: `Revoke card for ${card.student_name}?`,
      description: `Card ${card.card_number} will no longer be valid. This cannot be undone.`,
      confirmLabel: 'Revoke',
      destructive: true,
    })
    if (ok) {revokeMutation.mutate(card.id)}
  }

  return (
    <div className="space-y-4" data-testid="ready-to-print-queue">
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="idcard-status" className="block text-sm font-medium text-muted-foreground mb-1">
            Status
          </label>
          <select
            id="idcard-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as IDCardStatus)
              setSelected(new Set())
            }}
            className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-48">
          <label htmlFor="idcard-search" className="block text-sm font-medium text-muted-foreground mb-1">
            Search
          </label>
          <input
            id="idcard-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, admission or card number"
            className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <button
          onClick={handlePrintSelected}
          disabled={selected.size === 0 || printMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {printMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
          Print selected ({selected.size})
        </button>
        <div className="w-full sm:w-auto sm:min-w-60">
          <WatermarkOption value={watermark} onChange={setWatermark} disabled={printMutation.isPending} />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12" role="status" aria-label="Loading ID cards">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load ID cards"
          description="Please check your connection and try again."
          onRetry={() => refetch()}
        />
      ) : cards.length === 0 ? (
        <EmptyState
          icon={IdCard}
          title={status === 'ready_to_print' ? 'No cards waiting to be printed' : 'No cards found'}
          description={
            status === 'ready_to_print'
              ? 'New cards appear here automatically when a student is admitted.'
              : 'Try a different status or search.'
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    disabled={!isActive}
                    onChange={() => setSelected(allSelected ? new Set() : new Set(cards.map((c) => c.id)))}
                  />
                </th>
                <th className="px-4 py-3 text-left font-semibold">Card No</th>
                <th className="px-4 py-3 text-left font-semibold">Student</th>
                <th className="px-4 py-3 text-left font-semibold">Class</th>
                <th className="px-4 py-3 text-left font-semibold">Issued</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cards.map((card) => (
                <tr key={card.id}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${card.student_name}`}
                      checked={selected.has(card.id)}
                      disabled={!isActive}
                      onChange={() => toggle(card.id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono">{card.card_number}</td>
                  <td className="px-4 py-3">
                    {card.student_name}
                    <div className="text-xs text-muted-foreground">{card.admission_number}</div>
                  </td>
                  <td className="px-4 py-3">{card.section_name || 'N/A'}</td>
                  <td className="px-4 py-3">{new Date(card.issued_at).toLocaleDateString(intlLocale())}</td>
                  <td className="px-4 py-3 text-right">
                    {isActive && (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleReissue(card)}
                          disabled={reissueMutation.isPending}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-muted-foreground border border-border rounded-lg hover:text-foreground hover:border-foreground transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Reissue
                        </button>
                        <button
                          onClick={() => handleRevoke(card)}
                          disabled={revokeMutation.isPending}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                        >
                          <Ban className="w-4 h-4" />
                          Revoke
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}
      {dialog}
    </div>
  )
}
