/**
 * Mass edit for the selected students, in three steps: choose the change, check the preview (nothing is saved yet),
 * then apply. After applying, the change can be undone for 24 hours. Rows that cannot change say why.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { bulkEditService, type BulkEditChange, type BulkEditJob, type BulkEditKind, type BulkEditUndoResult } from '../../../services/api/bulkEditApi'
import { housesApi } from '../../../services/api/housesApi'
import { transportService } from '../../../services/api/transportApi'
import type { Section } from '../../../services/api/academicsApi'
import { serverMessage } from '../../identity/serverMessage'

const field = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm'
const HISTORY_KEY = ['bulk-edit', 'recent']

interface Props {
  open: boolean
  onClose: () => void
  studentIds: string[]
  sections: Section[]
  /** Called after something really changed (applied or undone), so the list can reload. */
  onChanged: () => void
}

function BusPicker({ side, route, stop, onChange }: {
  side: 'pickup' | 'drop'; route: string; stop: string; onChange: (next: { route: string; stop: string }) => void
}) {
  const { t } = useTranslation('common')
  const routes = useQuery({ queryKey: ['bulk-edit', 'routes'], queryFn: () => transportService.getRoutes(), retry: false })
  const stops = useQuery({ queryKey: ['bulk-edit', 'route-stops', route], enabled: !!route, retry: false,
    queryFn: () => transportService.getRouteStops({ route }) })
  return (
    <fieldset className="space-y-2 rounded-lg border border-border p-3 bg-card">
      <legend className="px-1 text-sm font-medium">{t(`bulkEdit.${side}`)}</legend>
      <label className="block text-sm">{t('bulkEdit.route')}
        <select className={field} value={route} onChange={(e) => onChange({ route: e.target.value, stop: '' })}>
          <option value="">{t('bulkEdit.leaveAsIs')}</option>
          {(routes.data?.results ?? []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      {route && (
        <label className="block text-sm">{t('bulkEdit.stop')}
          <select className={field} value={stop} onChange={(e) => onChange({ route, stop: e.target.value })}>
            <option value="">{t('bulkEdit.chooseStop')}</option>
            {(stops.data?.results ?? []).map((s) => <option key={s.bus_stop} value={s.bus_stop}>{s.bus_stop_name}</option>)}
          </select>
        </label>
      )}
    </fieldset>
  )
}

export function BulkEditDialog({ open, onClose, studentIds, sections, onChanged }: Props) {
  const { t } = useTranslation('common')
  const qc = useQueryClient()
  const [kind, setKind] = useState<BulkEditKind>('section')
  const [sectionId, setSectionId] = useState('')
  const [houseId, setHouseId] = useState<string | null>(null)
  const [houseChosen, setHouseChosen] = useState(false)
  const [pickup, setPickup] = useState({ route: '', stop: '' })
  const [drop, setDrop] = useState({ route: '', stop: '' })
  const [job, setJob] = useState<BulkEditJob | null>(null)
  const [undone, setUndone] = useState<BulkEditUndoResult | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const houses = useQuery({ queryKey: ['bulk-edit', 'houses'], queryFn: () => housesApi.listHouses(), enabled: open && kind === 'house', retry: false })

  const change = (): BulkEditChange | null => {
    if (kind === 'section') {return sectionId ? { kind, section_id: sectionId } : null}
    if (kind === 'house') {return houseChosen ? { kind, house_id: houseId } : null}
    const body: BulkEditChange = { kind: 'bus_stop' }
    if (pickup.stop) { body.pickup_route = pickup.route; body.pickup_stop = pickup.stop }
    if (drop.stop) { body.drop_route = drop.route; body.drop_stop = drop.stop }
    return pickup.stop || drop.stop ? body : null
  }

  const preview = useMutation({
    mutationFn: () => bulkEditService.preview(studentIds, change()!),
    onSuccess: (j) => { setProblem(null); setJob(j) },
    onError: (err) => setProblem(serverMessage(err) ?? t('bulkEdit.failed')),
  })
  const apply = useMutation({
    mutationFn: () => bulkEditService.apply(job!.id),
    onSuccess: (j) => { setProblem(null); setJob(j); void qc.invalidateQueries({ queryKey: HISTORY_KEY }); onChanged() },
    onError: (err) => setProblem(serverMessage(err) ?? t('bulkEdit.failed')),
  })
  const undo = useMutation({
    mutationFn: () => bulkEditService.undo(job!.id),
    onSuccess: (r) => { setUndone(r); void qc.invalidateQueries({ queryKey: HISTORY_KEY }); onChanged(); toast.success(t('bulkEdit.undoneToast', { count: r.restored_count })) },
    onError: (err) => setProblem(serverMessage(err) ?? t('bulkEdit.failed')),
  })

  const close = () => { setJob(null); setUndone(null); setProblem(null); onClose() }
  const step: 'choose' | 'preview' | 'done' = !job ? 'choose' : job.status === 'previewed' ? 'preview' : 'done'
  const ready = change() !== null

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) {close()} }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('bulkEdit.title', { count: job?.total ?? studentIds.length })}</DialogTitle>
          <DialogDescription>{t(`bulkEdit.help.${step}`)}</DialogDescription>
        </DialogHeader>

        {step === 'choose' && (
          <div className="space-y-4">
            <label className="block text-sm font-medium">{t('bulkEdit.what')}
              <select className={field} value={kind} onChange={(e) => setKind(e.target.value as BulkEditKind)}>
                <option value="section">{t('bulkEdit.kinds.section')}</option>
                <option value="house">{t('bulkEdit.kinds.house')}</option>
                <option value="bus_stop">{t('bulkEdit.kinds.bus_stop')}</option>
              </select>
            </label>
            {kind === 'section' && (
              <label className="block text-sm font-medium">{t('bulkEdit.section')}
                <select className={field} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                  <option value="">{t('bulkEdit.chooseSection')}</option>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </label>
            )}
            {kind === 'house' && (
              <label className="block text-sm font-medium">{t('bulkEdit.house')}
                <select className={field} value={houseChosen ? (houseId ?? '__none') : ''}
                  onChange={(e) => { const v = e.target.value; setHouseChosen(v !== ''); setHouseId(v === '__none' || v === '' ? null : v) }}>
                  <option value="">{t('bulkEdit.chooseHouse')}</option>
                  <option value="__none">{t('bulkEdit.noHouse')}</option>
                  {(houses.data ?? []).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
              </label>
            )}
            {kind === 'bus_stop' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <BusPicker side="pickup" route={pickup.route} stop={pickup.stop} onChange={setPickup} />
                <BusPicker side="drop" route={drop.route} stop={drop.stop} onChange={setDrop} />
              </div>
            )}
          </div>
        )}

        {step !== 'choose' && job && (
          <div className="space-y-3">
            <p className="text-sm font-medium" role="status" data-testid="bulk-summary">
              {step === 'preview'
                ? t('bulkEdit.previewSummary', { change: job.summary.will_change, unchanged: job.summary.unchanged, problems: job.summary.problems })
                : undone
                  ? t('bulkEdit.undoneSummary', { restored: undone.restored_count, conflicts: undone.conflict_count })
                  : job.status === 'undone'
                    ? t('bulkEdit.undoneToast', { count: job.restored_count })
                    : t('bulkEdit.doneSummary', { applied: job.applied_count, skipped: job.skipped_count })}
            </p>
            {undone && undone.conflicts.length > 0 && (
              <p className="text-sm text-amber-800" data-testid="bulk-conflicts">
                {t('bulkEdit.conflicts')}: {undone.conflicts.map((c) => c.name || c.student_id).join(', ')}
              </p>
            )}
            {job.rows && (
              <div className="max-h-72 overflow-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted/60 text-left">
                    <tr><th className="px-3 py-2">{t('bulkEdit.col.student')}</th><th className="px-3 py-2">{t('bulkEdit.col.from')}</th><th className="px-3 py-2">{t('bulkEdit.col.to')}</th><th className="px-3 py-2">{t('bulkEdit.col.result')}</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {job.rows.map((r) => (
                      <tr key={r.student_id} data-testid="bulk-row" className={r.problem ? 'bg-red-50' : ''}>
                        <td className="px-3 py-2">{r.name || '-'}<span className="block text-xs text-muted-foreground">{r.admission_number}</span></td>
                        <td className="px-3 py-2">{r.from || '-'}</td>
                        <td className="px-3 py-2">{r.to || '-'}</td>
                        <td className="px-3 py-2">
                          {r.problem ? <span className="text-red-700">{r.problem}</span>
                            : r.skip ? <span className="text-muted-foreground">{t('bulkEdit.alreadyThere')}</span>
                            : <span className="text-green-700">{t('bulkEdit.willChange')}</span>}
                          {r.warning && <span className="block text-xs text-amber-700">{r.warning}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}

        <DialogFooter className="gap-2">
          {step === 'choose' && (
            <>
              <Button variant="outline" onClick={close}>{t('cancel')}</Button>
              <Button disabled={!ready || preview.isPending} onClick={() => preview.mutate()}>{t('bulkEdit.preview')}</Button>
            </>
          )}
          {step === 'preview' && job && (
            <>
              <Button variant="outline" onClick={() => { setJob(null); setProblem(null) }}>{t('back')}</Button>
              <Button disabled={job.summary.will_change === 0 || apply.isPending} onClick={() => apply.mutate()}>
                {t('bulkEdit.apply', { count: job.summary.will_change })}
              </Button>
            </>
          )}
          {step === 'done' && job && (
            <>
              {job.can_undo && !undone && (
                <Button variant="outline" disabled={undo.isPending} onClick={() => undo.mutate()}>{t('bulkEdit.undo')}</Button>
              )}
              <Button onClick={close}>{t('close')}</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The school's recent mass edits, each with an Undo while its 24 hours last. */
export function BulkEditHistory({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged: () => void }) {
  const { t, i18n } = useTranslation('common')
  const qc = useQueryClient()
  const { data, isLoading, isError } = useQuery({ queryKey: HISTORY_KEY, queryFn: () => bulkEditService.recent(), enabled: open, retry: false })
  const undo = useMutation({
    mutationFn: (id: string) => bulkEditService.undo(id),
    onSuccess: (r) => { toast.success(t('bulkEdit.undoneSummary', { restored: r.restored_count, conflicts: r.conflict_count })); void qc.invalidateQueries({ queryKey: HISTORY_KEY }); onChanged() },
    onError: (err) => toast.error(serverMessage(err) ?? t('bulkEdit.failed')),
  })
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(i18n.language) : '')
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) {onClose()} }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('bulkEdit.historyTitle')}</DialogTitle>
          <DialogDescription>{t('bulkEdit.historyHelp')}</DialogDescription>
        </DialogHeader>
        {isLoading && <p role="status" className="text-sm">{t('loading')}</p>}
        {isError && <p role="alert" className="text-sm text-destructive">{t('bulkEdit.historyError')}</p>}
        {data && data.length === 0 && <p className="text-sm text-muted-foreground">{t('bulkEdit.historyEmpty')}</p>}
        <ul className="space-y-2">
          {data?.map((j) => (
            <li key={j.id} data-testid="bulk-history-row" className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
              <span>
                <span className="block font-medium">{t(`bulkEdit.kinds.${j.kind}`)}: {t('bulkEdit.historyCounts', { count: j.status === 'undone' ? j.restored_count : j.applied_count })}</span>
                <span className="block text-xs text-muted-foreground">{when(j.applied_at)} · {t(`bulkEdit.status.${j.status}`)}</span>
              </span>
              {j.can_undo && <Button size="sm" variant="outline" disabled={undo.isPending} onClick={() => undo.mutate(j.id)}>{t('bulkEdit.undo')}</Button>}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
