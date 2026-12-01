import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { employeeApi } from '../../services/api/hrApi'
import { useSections } from '../../hooks/useAcademics'
import {
  useApproveSubstitution,
  useCancelSubstitution,
  useCompleteSubstitution,
  useCreateSubstitution,
  useSectionTimetable,
  useSubstitutions,
} from '../../hooks/useTimetable'
import { SubstitutionStatus, type SubstitutionEntry } from '../../types/timetable.types'

export function SubstitutionRow({
  sub,
  onAction,
  busy,
}: {
  sub: SubstitutionEntry
  onAction: (kind: 'approve' | 'complete' | 'cancel', id: string) => void
  busy?: boolean
}) {
  const open = sub.status === SubstitutionStatus.PENDING || sub.status === SubstitutionStatus.APPROVED
  return (
    <tr>
      <td className="border p-2">{sub.date}</td>
      <td className="border p-2">
        {sub.section_name} - {sub.subject_name} ({sub.period_name})
      </td>
      <td className="border p-2">
        {sub.original_teacher_name ?? '-'} {'->'} {sub.substitute_teacher_name}
      </td>
      <td className="border p-2 capitalize">{sub.status}</td>
      <td className="border p-2 space-x-2 whitespace-nowrap">
        {sub.status === SubstitutionStatus.PENDING && (
          <Button size="sm" disabled={busy} onClick={() => onAction('approve', sub.id)}>
            Approve
          </Button>
        )}
        {open && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onAction('complete', sub.id)}>
            Complete
          </Button>
        )}
        {sub.status !== SubstitutionStatus.COMPLETED && sub.status !== SubstitutionStatus.CANCELLED && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onAction('cancel', sub.id)}>
            Cancel
          </Button>
        )}
      </td>
    </tr>
  )
}

export function SubstitutionsPanel() {
  const [statusFilter, setStatusFilter] = useState<SubstitutionStatus | ''>('')
  const { data, isLoading } = useSubstitutions(statusFilter ? { status: statusFilter } : undefined)
  const approve = useApproveSubstitution()
  const complete = useCompleteSubstitution()
  const cancel = useCancelSubstitution()
  const create = useCreateSubstitution()

  const [sectionId, setSectionId] = useState('')
  const [form, setForm] = useState({ original_entry: '', substitute_teacher: '', date: '', reason: '' })
  const { data: sectionsData } = useSections({ is_active: true })
  const { data: entries = [] } = useSectionTimetable(sectionId)
  const { data: teachers = [] } = useQuery({
    queryKey: ['employees', 'forSubstitution'],
    queryFn: async () => {
      const res = await employeeApi.getAll()
      const rows = (res as unknown as { results?: unknown[] }).results ?? res
      return rows as { id: string; name: string }[]
    },
  })

  const onAction = async (kind: 'approve' | 'complete' | 'cancel', id: string) => {
    try {
      if (kind === 'approve') await approve.mutateAsync(id)
      if (kind === 'complete') await complete.mutateAsync(id)
      if (kind === 'cancel') await cancel.mutateAsync(id)
      toast.success(`Substitution ${kind}d`)
    } catch {
      toast.error(`Could not ${kind} the substitution`)
    }
  }

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create.mutateAsync({ ...form })
      toast.success('Substitution requested')
      setForm({ original_entry: '', substitute_teacher: '', date: '', reason: '' })
    } catch {
      toast.error('Could not create the substitution')
    }
  }

  const rows = data?.results ?? []
  const selectClass = 'border rounded-md px-3 py-2 text-sm bg-background'
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>New substitution</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="grid gap-3 md:grid-cols-2">
            <select aria-label="Section" className={selectClass} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              <option value="">Section</option>
              {(sectionsData?.results ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
            <select aria-label="Period" required className={selectClass} value={form.original_entry} onChange={(e) => setForm({ ...form, original_entry: e.target.value })}>
              <option value="">Class to cover</option>
              {entries.map((en) => (
                <option key={en.id} value={en.id}>
                  {en.day_name} {en.period_name} - {en.subject_name} ({en.teacher_name})
                </option>
              ))}
            </select>
            <select aria-label="Substitute teacher" required className={selectClass} value={form.substitute_teacher} onChange={(e) => setForm({ ...form, substitute_teacher: e.target.value })}>
              <option value="">Substitute teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <input aria-label="Date" type="date" required className={selectClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input aria-label="Reason" placeholder="Reason" className={`${selectClass} md:col-span-2`} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            <div className="md:col-span-2">
              <Button type="submit" disabled={create.isPending}>Request substitution</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Substitutions</CardTitle>
          <select aria-label="Status filter" className={selectClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as SubstitutionStatus | '')}>
            <option value="">All statuses</option>
            {Object.values(SubstitutionStatus).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No substitutions.</p>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {['Date', 'Class', 'Teacher', 'Status', ''].map((h) => (
                    <th key={h} className="border p-2 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <SubstitutionRow key={s.id} sub={s} onAction={onAction} />
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
