/**
 * Shared editor for the health record fields a parent (or the school) may edit.
 * Controlled: the parent page owns the values and the save call.
 */
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  MAX_LIST_ITEMS,
  SEVERITIES,
  type AllergySeverity,
  type HealthFormValues,
} from '@/services/api/healthApi'

interface Props {
  values: HealthFormValues
  onChange: (next: HealthFormValues) => void
  errors?: Record<string, string>
  disabled?: boolean
}

const selectClass = 'h-9 rounded-md border border-border bg-white px-2 text-sm'

function FieldError({ message }: { message?: string }) {
  return message ? <p role="alert" className="text-sm text-red-600 mt-1">{message}</p> : null
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">{title}</legend>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      {children}
    </fieldset>
  )
}

export function HealthFormEditor({ values, onChange, errors = {}, disabled }: Props) {
  const set = <K extends keyof HealthFormValues>(key: K, value: HealthFormValues[K]) =>
    onChange({ ...values, [key]: value })

  return (
    <div className="space-y-6">
      <Section title="Allergies" hint="Food, medicine, insect or other allergies.">
        {values.allergies.map((a, i) => (
          <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr_9rem_1fr_auto] gap-2 items-start">
            <Input
              aria-label={`Allergy ${i + 1} name`} placeholder="Allergic to (e.g. peanuts)" maxLength={100}
              value={a.name} disabled={disabled}
              onChange={(e) => set('allergies', values.allergies.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
            />
            <select
              aria-label={`Allergy ${i + 1} severity`} className={selectClass} value={a.severity} disabled={disabled}
              onChange={(e) => set('allergies', values.allergies.map((x, j) => (j === i ? { ...x, severity: e.target.value as AllergySeverity } : x)))}
            >
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <Input
              aria-label={`Allergy ${i + 1} reaction`} placeholder="What happens (e.g. swelling)" maxLength={200}
              value={a.reaction} disabled={disabled}
              onChange={(e) => set('allergies', values.allergies.map((x, j) => (j === i ? { ...x, reaction: e.target.value } : x)))}
            />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove allergy ${i + 1}`} disabled={disabled}
              onClick={() => set('allergies', values.allergies.filter((_, j) => j !== i))}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <FieldError message={errors.allergies} />
        <Button type="button" variant="outline" size="sm" disabled={disabled || values.allergies.length >= MAX_LIST_ITEMS}
          onClick={() => set('allergies', [...values.allergies, { name: '', severity: 'mild', reaction: '', note: '' }])}>
          <Plus className="w-4 h-4 mr-1" /> Add allergy
        </Button>
      </Section>

      <Section title="Health conditions" hint="For example asthma or diabetes. Tick 'Staff must know' if teachers need to act on it.">
        {values.conditions.map((c, i) => (
          <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
            <Input
              aria-label={`Condition ${i + 1} name`} placeholder="Condition" maxLength={100}
              value={c.name} disabled={disabled}
              onChange={(e) => set('conditions', values.conditions.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
            />
            <Input
              aria-label={`Condition ${i + 1} note`} placeholder="What should staff do?" maxLength={300}
              value={c.note} disabled={disabled}
              onChange={(e) => set('conditions', values.conditions.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))}
            />
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={c.alert} disabled={disabled}
                onChange={(e) => set('conditions', values.conditions.map((x, j) => (j === i ? { ...x, alert: e.target.checked } : x)))} />
              Staff must know
            </label>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove condition ${i + 1}`} disabled={disabled}
              onClick={() => set('conditions', values.conditions.filter((_, j) => j !== i))}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <FieldError message={errors.conditions} />
        <Button type="button" variant="outline" size="sm" disabled={disabled || values.conditions.length >= MAX_LIST_ITEMS}
          onClick={() => set('conditions', [...values.conditions, { name: '', note: '', alert: false }])}>
          <Plus className="w-4 h-4 mr-1" /> Add condition
        </Button>
      </Section>

      <Section title="Regular medicine" hint="Only medicine taken regularly. Visible to the school office, not to teachers.">
        {values.regular_medication.map((m, i) => (
          <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
            <Input aria-label={`Medicine ${i + 1} name`} placeholder="Medicine" maxLength={100} value={m.name} disabled={disabled}
              onChange={(e) => set('regular_medication', values.regular_medication.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <Input aria-label={`Medicine ${i + 1} dose`} placeholder="Dose" maxLength={100} value={m.dose} disabled={disabled}
              onChange={(e) => set('regular_medication', values.regular_medication.map((x, j) => (j === i ? { ...x, dose: e.target.value } : x)))} />
            <Input aria-label={`Medicine ${i + 1} timing`} placeholder="When" maxLength={100} value={m.timing} disabled={disabled}
              onChange={(e) => set('regular_medication', values.regular_medication.map((x, j) => (j === i ? { ...x, timing: e.target.value } : x)))} />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove medicine ${i + 1}`} disabled={disabled}
              onClick={() => set('regular_medication', values.regular_medication.filter((_, j) => j !== i))}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <FieldError message={errors.regular_medication} />
        <Button type="button" variant="outline" size="sm" disabled={disabled || values.regular_medication.length >= MAX_LIST_ITEMS}
          onClick={() => set('regular_medication', [...values.regular_medication, { name: '', dose: '', timing: '', note: '' }])}>
          <Plus className="w-4 h-4 mr-1" /> Add medicine
        </Button>
      </Section>

      <Section title="Emergency contact doctor">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <Input aria-label="Doctor name" placeholder="Doctor name" maxLength={100} value={values.emergency_doctor_name} disabled={disabled}
            onChange={(e) => set('emergency_doctor_name', e.target.value)} />
          <div>
            <Input aria-label="Doctor phone" placeholder="Doctor phone" inputMode="tel" maxLength={20} value={values.emergency_doctor_phone} disabled={disabled}
              onChange={(e) => set('emergency_doctor_phone', e.target.value)} />
            <FieldError message={errors.emergency_doctor_phone} />
          </div>
          <Input aria-label="Preferred hospital" placeholder="Preferred hospital" maxLength={150} value={values.preferred_hospital} disabled={disabled}
            onChange={(e) => set('preferred_hospital', e.target.value)} />
        </div>
      </Section>

      <Section title="Other notes">
        <Textarea aria-label="Emergency instructions" placeholder="What should the school do in an emergency?" maxLength={1000}
          value={values.emergency_instructions} disabled={disabled} onChange={(e) => set('emergency_instructions', e.target.value)} />
        <Textarea aria-label="Dietary notes" placeholder="Dietary notes" maxLength={1000}
          value={values.dietary_notes} disabled={disabled} onChange={(e) => set('dietary_notes', e.target.value)} />
        <Textarea aria-label="Vision and hearing notes" placeholder="Vision or hearing notes (for example glasses)" maxLength={1000}
          value={values.vision_hearing_notes} disabled={disabled} onChange={(e) => set('vision_hearing_notes', e.target.value)} />
      </Section>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={values.parent_consent_to_treat} disabled={disabled}
          onChange={(e) => set('parent_consent_to_treat', e.target.checked)} />
        <span>I agree that the school may arrange first aid or urgent medical treatment for my child if I cannot be reached.</span>
      </label>
    </div>
  )
}
