import { intlLocale, schoolTodayIso } from '@/lib/locale'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { BadgeCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import {
  useAddSickBay, useAddVaccination, useAdminHealthRecord, useDeleteVaccination,
  useSaveAdminHealthRecord, useSickBay, useVaccinations, useVerifyHealthRecord,
} from '@/hooks/useHealth'
import { healthErrorMessage, toFormValues, validateHealthForm, type HealthFormValues } from '@/services/api/healthApi'
import { HealthFormEditor } from './HealthFormEditor'
import { ScreeningsPanel } from './ScreeningsPanel'
import { useMarkVaccinationGiven } from '@/hooks/useNurse'

const card = 'bg-white rounded-lg border border-border p-4 md:p-6 space-y-4'

function Vaccinations({ studentId }: { studentId: string }) {
  const { data = [], isError } = useVaccinations(studentId)
  const add = useAddVaccination(studentId)
  const del = useDeleteVaccination(studentId)
  const given = useMarkVaccinationGiven()
  const [form, setForm] = useState({ vaccine_name: '', dose_number: 1, date_given: '', due_date: '', next_due_date: '' })

  const submit = async () => {
    if (!form.vaccine_name.trim()) {
      toast.error('Enter the vaccine name.')
      return
    }
    if (!form.date_given && !form.due_date) {
      toast.error('Enter the date given or the due date.')
      return
    }
    try {
      await add.mutateAsync({
        vaccine_name: form.vaccine_name.trim(), dose_number: form.dose_number,
        date_given: form.date_given || null, due_date: form.due_date || null,
        next_due_date: form.next_due_date || null, note: '',
      })
      setForm({ vaccine_name: '', dose_number: 1, date_given: '', due_date: '', next_due_date: '' })
    } catch (e) {
      toast.error(healthErrorMessage(e))
    }
  }
  const today = schoolTodayIso()
  return (
    <section className={card} aria-label="Vaccinations">
      <h2 className="text-lg font-semibold">Vaccinations</h2>
      {isError && <p role="alert" className="text-sm text-red-600">Could not load vaccinations.</p>}
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="text-left text-muted-foreground"><th>Vaccine</th><th>Dose</th><th>Given</th><th>Due</th><th>Next dose</th><th /></tr></thead>
        <tbody>
          {data.length === 0 && <tr><td colSpan={6} className="py-2 text-muted-foreground">No vaccinations recorded.</td></tr>}
          {data.map((v) => (
            <tr key={v.id} className="border-t border-border">
              <td className="py-2">{v.vaccine_name}</td><td>{v.dose_number}</td>
              <td>{v.date_given ?? '-'}</td>
              <td className={!v.date_given && v.due_date && v.due_date < today ? 'text-red-600 font-medium' : ''}>
                {v.due_date ?? '-'}{!v.date_given && v.due_date && v.due_date < today ? ' (overdue)' : ''}
              </td>
              <td className={v.date_given && v.next_due_date && v.next_due_date < today ? 'text-red-600 font-medium' : ''}>
                {v.next_due_date ?? '-'}
              </td>
              <td className="text-right whitespace-nowrap">
                {!v.date_given && (
                  <Button type="button" variant="outline" size="sm" aria-label={`Mark ${v.vaccine_name} given today`}
                    disabled={given.isPending}
                    onClick={() => given.mutate({ studentId, id: v.id }, { onError: (e) => toast.error(healthErrorMessage(e)) })}>
                    Mark given
                  </Button>
                )}
                <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${v.vaccine_name}`}
                  onClick={() => del.mutate(v.id, { onError: (e) => toast.error(healthErrorMessage(e)) })}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
        <Input aria-label="Vaccine name" placeholder="Vaccine" maxLength={100} value={form.vaccine_name}
          onChange={(e) => setForm({ ...form, vaccine_name: e.target.value })} />
        <Input aria-label="Dose number" type="number" min={1} max={20} value={form.dose_number}
          onChange={(e) => setForm({ ...form, dose_number: Number(e.target.value) || 1 })} />
        <Input aria-label="Date given" type="date" value={form.date_given} onChange={(e) => setForm({ ...form, date_given: e.target.value })} />
        <Input aria-label="Due date" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
        <Input aria-label="Next dose due" type="date" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} />
        <Button type="button" onClick={() => void submit()} disabled={add.isPending}>Add</Button>
      </div>
    </section>
  )
}

function SickBay({ studentId }: { studentId: string }) {
  const { data = [], isError } = useSickBay(studentId)
  const add = useAddSickBay(studentId)
  const [form, setForm] = useState({ complaint: '', action_taken: '', parent_informed: false })
  const submit = async () => {
    if (!form.complaint.trim()) {
      toast.error('Enter the complaint.')
      return
    }
    try {
      await add.mutateAsync({ ...form, complaint: form.complaint.trim() })
      setForm({ complaint: '', action_taken: '', parent_informed: false })
    } catch (e) {
      toast.error(healthErrorMessage(e))
    }
  }
  return (
    <section className={card} aria-label="Sick bay log">
      <h2 className="text-lg font-semibold">Sick bay visits</h2>
      {isError && <p role="alert" className="text-sm text-red-600">Could not load sick bay visits.</p>}
      <ul className="divide-y divide-border text-sm">
        {data.length === 0 && <li className="py-2 text-muted-foreground">No visits recorded.</li>}
        {data.map((v) => (
          <li key={v.id} className="py-2">
            <span className="font-medium">{new Date(v.visited_at).toLocaleString(intlLocale())}</span>: {v.complaint}
            {v.action_taken && <span className="text-muted-foreground"> / {v.action_taken}</span>}
            <span className="ml-2 text-xs text-muted-foreground">{v.parent_informed ? 'Parent informed' : 'Parent not informed'}</span>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
        <Input aria-label="Complaint" placeholder="Complaint" maxLength={300} value={form.complaint}
          onChange={(e) => setForm({ ...form, complaint: e.target.value })} />
        <Input aria-label="Action taken" placeholder="Action taken" maxLength={300} value={form.action_taken}
          onChange={(e) => setForm({ ...form, action_taken: e.target.value })} />
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" checked={form.parent_informed} onChange={(e) => setForm({ ...form, parent_informed: e.target.checked })} />
          Parent informed
        </label>
        <Button type="button" onClick={() => void submit()} disabled={add.isPending}>Add visit</Button>
      </div>
    </section>
  )
}

/** School admin view of one student's health record. */
export function AdminHealthPanel({ studentId }: { studentId: string }) {
  const { data, isLoading, isError, refetch } = useAdminHealthRecord(studentId)
  const save = useSaveAdminHealthRecord(studentId)
  const verify = useVerifyHealthRecord(studentId)
  const [values, setValues] = useState<HealthFormValues | null>(null)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (data && values === null) {
      setValues(toFormValues(data))
      setNotes(data.notes_for_staff ?? '')
    }
  }, [data, values])

  if (isLoading) {return <SkeletonCard />}
  if (isError || !data || !values) {
    return <ErrorState title="Could not load the health record" description="Please try again." onRetry={refetch} />
  }

  const onSave = async () => {
    const found = validateHealthForm(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {return}
    try {
      await save.mutateAsync({ ...values, notes_for_staff: notes })
      toast.success('Health record saved.')
    } catch (e) {
      toast.error(healthErrorMessage(e))
    }
  }
  const onVerify = async () => {
    try {
      await verify.mutateAsync()
      toast.success('Marked as verified.')
    } catch (e) {
      toast.error(healthErrorMessage(e))
    }
  }

  return (
    <div className="space-y-6">
      <section className={card} aria-label="Health record">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Health record</h2>
          <div className="flex items-center gap-2">
            {data.needs_verification && (
              <span className="rounded-full bg-amber-100 text-amber-800 text-xs px-2 py-1">Parent submitted: needs verification</span>
            )}
            {data.verified && (
              <span className="rounded-full bg-green-100 text-green-800 text-xs px-2 py-1 flex items-center gap-1">
                <BadgeCheck className="w-3 h-3" /> Verified{data.verified_by_name ? ` by ${data.verified_by_name}` : ''}
              </span>
            )}
            <Button type="button" variant="outline" size="sm" disabled={!data.has_record || verify.isPending} onClick={() => void onVerify()}>
              Mark verified
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Blood group (from the student profile): {data.blood_group || 'not recorded'}. Every view and change is logged.
        </p>
        <HealthFormEditor values={values} onChange={setValues} errors={errors} disabled={save.isPending} />
        <div>
          <label htmlFor="notes-for-staff" className="font-semibold text-sm">Internal notes (office only, never shown to parents or teachers)</label>
          <Textarea id="notes-for-staff" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <Input aria-label="Insurance note" placeholder="Insurance note" maxLength={300} value={values.insurance_note}
          onChange={(e) => setValues({ ...values, insurance_note: e.target.value })} />
        <Button type="button" onClick={() => void onSave()} disabled={save.isPending}>
          {save.isPending ? 'Saving...' : 'Save record'}
        </Button>
      </section>
      <Vaccinations studentId={studentId} />
      <ScreeningsPanel studentId={studentId} />
      <SickBay studentId={studentId} />
    </div>
  )
}
