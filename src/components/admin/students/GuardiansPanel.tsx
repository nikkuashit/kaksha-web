/**
 * Guardians panel for the student detail page: safety flags as badges, call-order up/down
 * buttons, edit-flags dialog, end-date / restore, and pickup restriction notes with expiry.
 * Read-only for school staff (`canEdit` false).
 */
import { useState } from 'react'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, Lock, ShieldAlert, UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { ListSkeleton } from '@/components/ui/loading-skeleton'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  useClearRestriction, useEndGuardian, useGuardians, useReorderGuardians, useRestoreGuardian,
  useSetRestriction, useUpdateGuardianFlags,
} from '@/hooks/useGuardians'
import {
  FLAG_LABELS, guardianErrorMessage, guardiansService, moveItem, type Guardian, type GuardianFlags, type RevealedContact,
} from '@/services/api/guardiansApi'

/** Phone and e-mail of a guardian. When the API sent them masked, a button fetches the real ones (audited on the server). */
function GuardianContact({ guardian }: { guardian: Guardian }) {
  const [real, setReal] = useState<RevealedContact | null>(null)
  const [busy, setBusy] = useState(false)
  const show = async () => {
    setBusy(true)
    try {
      setReal(await guardiansService.revealContact(guardian.guardian_id))
    } catch {
      toast.error('Could not show the contact details. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const phone = real?.phone ?? guardian.phone
  const email = real?.email ?? guardian.email
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      {guardian.contact_masked && !real && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
      <span data-testid="guardian-contact">{phone}{email ? `, ${email}` : ''}</span>
      {guardian.contact_masked && !real && (
        <Button size="sm" variant="outline" disabled={busy} aria-label={`Show contact details of ${guardian.name}`} onClick={() => void show()}>
          Show
        </Button>
      )}
    </p>
  )
}

type FlagKey = keyof typeof FLAG_LABELS
const FLAG_KEYS = Object.keys(FLAG_LABELS) as FlagKey[]

export function FlagBadges({ guardian }: { guardian: Guardian }) {
  const on = FLAG_KEYS.filter((k) => guardian[k])
  return (
    <div className="flex flex-wrap gap-1">
      {on.map((k) => (
        <span key={k} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
          {FLAG_LABELS[k]}
        </span>
      ))}
      {!guardian.portal_access && (
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">No portal access</span>
      )}
      {guardian.is_ended && (
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
          Ended {guardian.end_date}
        </span>
      )}
    </div>
  )
}

function EditFlagsDialog({ guardian, studentId, onClose }: { guardian: Guardian | null; studentId: string; onClose: () => void }) {
  const update = useUpdateGuardianFlags(studentId)
  const [flags, setFlags] = useState<GuardianFlags>({})
  const [seen, setSeen] = useState<string | null>(null)
  if (guardian && seen !== guardian.id) {
    setSeen(guardian.id)
    setFlags(Object.fromEntries(FLAG_KEYS.map((k) => [k, guardian[k]])))
  }

  const save = async () => {
    if (!guardian) {return}
    try {
      await update.mutateAsync({ guardianId: guardian.guardian_id, flags })
      toast.success('Guardian updated.')
      onClose()
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }

  return (
    <Dialog open={guardian !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {guardian?.name}</DialogTitle>
          <DialogDescription>Turning off portal access hides this child from the guardian's login.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {FLAG_KEYS.map((k) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(flags[k])}
                onChange={(e) => setFlags((f) => ({ ...f, [k]: e.target.checked }))}
              />
              {FLAG_LABELS[k]}
            </label>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={update.isPending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EndDialog({ guardian, studentId, onClose }: { guardian: Guardian | null; studentId: string; onClose: () => void }) {
  const end = useEndGuardian(studentId)
  const [date, setDate] = useState('')
  const confirm = async () => {
    if (!guardian) {return}
    try {
      await end.mutateAsync({ guardianId: guardian.guardian_id, endDate: date || undefined })
      toast.success('Relationship ended.')
      setDate('')
      onClose()
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }
  return (
    <Dialog open={guardian !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>End relationship with {guardian?.name}?</DialogTitle>
          <DialogDescription>
            From the end date, this guardian no longer sees the child in the parent app. You can restore it later.
          </DialogDescription>
        </DialogHeader>
        <Label htmlFor="end-date">End date (leave empty for today)</Label>
        <Input id="end-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" onClick={confirm} disabled={end.isPending}>End relationship</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RestrictionDialog({ guardian, studentId, onClose }: { guardian: Guardian | null; studentId: string; onClose: () => void }) {
  const set = useSetRestriction(studentId)
  const clear = useClearRestriction(studentId)
  const [note, setNote] = useState('')
  const [expires, setExpires] = useState('')
  const [seen, setSeen] = useState<string | null>(null)
  if (guardian && seen !== guardian.id) {
    setSeen(guardian.id)
    setNote(guardian.restriction_note)
    setExpires(guardian.restriction_expires_on ?? '')
  }

  const save = async () => {
    if (!guardian) {return}
    if (!note.trim()) {
      toast.error('Enter the restriction note.')
      return
    }
    try {
      await set.mutateAsync({ guardianId: guardian.guardian_id, note: note.trim(), expiresOn: expires || null })
      toast.success('Restriction saved.')
      onClose()
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }
  const remove = async () => {
    if (!guardian) {return}
    try {
      await clear.mutateAsync(guardian.guardian_id)
      toast.success('Restriction cleared.')
      onClose()
    } catch (e) {
      toast.error(guardianErrorMessage(e))
    }
  }

  return (
    <Dialog open={guardian !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restriction for {guardian?.name}</DialogTitle>
          <DialogDescription>Shown to gate and office staff as a critical alert on this student.</DialogDescription>
        </DialogHeader>
        <Label htmlFor="restriction-note">Note</Label>
        <Textarea id="restriction-note" value={note} onChange={(e) => setNote(e.target.value)} />
        <Label htmlFor="restriction-expiry">Expires on (optional)</Label>
        <Input id="restriction-expiry" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
        <DialogFooter>
          {guardian?.restriction_note && (
            <Button variant="outline" onClick={remove} disabled={clear.isPending}>Clear restriction</Button>
          )}
          <Button onClick={save} disabled={set.isPending}>Save restriction</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function GuardiansPanel({ studentId, canEdit = false }: { studentId: string; canEdit?: boolean }) {
  const [showEnded, setShowEnded] = useState(false)
  const { data, isLoading, isError, refetch } = useGuardians(studentId, showEnded)
  const reorder = useReorderGuardians(studentId)
  const restore = useRestoreGuardian(studentId)
  const [editing, setEditing] = useState<Guardian | null>(null)
  const [ending, setEnding] = useState<Guardian | null>(null)
  const [restricting, setRestricting] = useState<Guardian | null>(null)

  const guardians = data?.results ?? []
  const active = guardians.filter((g) => !g.is_ended)

  const move = (guardian: Guardian, direction: -1 | 1) => {
    const ids = active.map((g) => g.guardian_id)
    const next = moveItem(ids, ids.indexOf(guardian.guardian_id), direction)
    if (next === ids) {return}
    reorder.mutate(next, { onError: (e) => toast.error(guardianErrorMessage(e)) })
  }

  return (
    <section className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-4" aria-label="Guardians">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Guardians</h2>
          <p className="text-sm text-muted-foreground">Listed in call order, first to call at the top.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} />
          Show ended
        </label>
      </div>

      {isLoading && <ListSkeleton items={3} />}
      {isError && <ErrorState title="Could not load guardians" onRetry={() => refetch()} />}
      {data && guardians.length === 0 && (
        <EmptyState icon={UserCheck} title="No guardians linked" description="Guardians are added at admission or by import." />
      )}

      <ul className="space-y-3">
        {guardians.map((g) => {
          const idx = active.findIndex((a) => a.guardian_id === g.guardian_id)
          return (
            <li key={g.id} className={`rounded-md border border-border p-3 space-y-2 ${g.is_ended ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">
                    {g.name} <span className="text-sm text-muted-foreground capitalize">({g.relation})</span>
                  </p>
                  <GuardianContact guardian={g} />
                </div>
                {canEdit && (
                  <div className="flex flex-wrap items-center gap-1">
                    {!g.is_ended && (
                      <>
                        <Button size="icon-sm" variant="ghost" aria-label={`Move ${g.name} up`} disabled={idx <= 0 || reorder.isPending} onClick={() => move(g, -1)}>
                          <ArrowUp className="w-4 h-4" />
                        </Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Move ${g.name} down`} disabled={idx < 0 || idx >= active.length - 1 || reorder.isPending} onClick={() => move(g, 1)}>
                          <ArrowDown className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setEditing(g)}>Edit flags</Button>
                    <Button size="sm" variant="outline" onClick={() => setRestricting(g)}>Restriction</Button>
                    {g.is_ended || g.end_date ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={restore.isPending}
                        onClick={() => restore.mutate(g.guardian_id, { onError: (e) => toast.error(guardianErrorMessage(e)) })}
                      >
                        Restore
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setEnding(g)}>End</Button>
                    )}
                  </div>
                )}
              </div>
              <FlagBadges guardian={g} />
              {g.restriction_active && (
                <p className="flex items-start gap-1.5 rounded bg-red-50 p-2 text-sm text-red-700">
                  <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    {g.restriction_note}
                    {g.restriction_expires_on ? ` (until ${g.restriction_expires_on})` : ''}
                  </span>
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <EditFlagsDialog guardian={editing} studentId={studentId} onClose={() => setEditing(null)} />
      <EndDialog guardian={ending} studentId={studentId} onClose={() => setEnding(null)} />
      <RestrictionDialog guardian={restricting} studentId={studentId} onClose={() => setRestricting(null)} />
    </section>
  )
}
