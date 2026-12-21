import { schoolTodayIso } from '@/lib/locale'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAddScreening, useDeleteScreening, useScreenings } from '@/hooks/useNurse'
import { healthErrorMessage } from '@/services/api/healthApi'
import { SCREENING_RESULTS, SCREENING_TYPES, type ScreeningResult, type ScreeningType } from '@/services/api/nurseApi'

const selectClass = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'

/** Health screenings (vision, hearing, dental, height/weight). Admin and nurse only. */
export function ScreeningsPanel({ studentId }: { studentId: string }) {
  const { t } = useTranslation('nav')
  const { data = [], isError } = useScreenings(studentId)
  const add = useAddScreening(studentId)
  const del = useDeleteScreening(studentId)
  const today = schoolTodayIso()
  const blank = { screening_type: 'vision' as ScreeningType, screened_on: today, result: 'normal' as ScreeningResult, result_note: '', height_cm: '', weight_kg: '' }
  const [f, setF] = useState(blank)

  const submit = async () => {
    try {
      await add.mutateAsync({
        screening_type: f.screening_type, screened_on: f.screened_on, result: f.result,
        result_note: f.result_note, height_cm: f.height_cm || null, weight_kg: f.weight_kg || null,
      })
      toast.success(t('wellbeing.nurse.screeningSaved'))
      setF(blank)
    } catch (e) {
      toast.error(healthErrorMessage(e))
    }
  }

  return (
    <section className="bg-white rounded-lg border border-border p-4 md:p-6 space-y-4" aria-label={t('wellbeing.nurse.screenings')}>
      <h2 className="text-lg font-semibold">{t('wellbeing.nurse.screenings')}</h2>
      {isError && <p role="alert" className="text-sm text-red-600">{t('wellbeing.nurse.loadError')}</p>}
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th>{t('wellbeing.nurse.screeningType')}</th><th>{t('wellbeing.nurse.screenedOn')}</th>
            <th>{t('wellbeing.nurse.result')}</th><th>{t('wellbeing.nurse.height')}</th>
            <th>{t('wellbeing.nurse.weight')}</th><th>{t('wellbeing.nurse.bmi')}</th><th />
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr><td colSpan={7} className="py-2 text-muted-foreground">{t('wellbeing.nurse.screeningNone')}</td></tr>
          )}
          {data.map((s) => (
            <tr key={s.id} className="border-t border-border">
              <td className="py-2">{t(`wellbeing.nurse.screeningType_${s.screening_type}`)}</td>
              <td>{s.screened_on}</td>
              <td>{t(`wellbeing.nurse.result_${s.result}`)}{s.result_note ? `: ${s.result_note}` : ''}</td>
              <td>{s.height_cm ?? '-'}</td><td>{s.weight_kg ?? '-'}</td><td>{s.bmi ?? '-'}</td>
              <td className="text-right">
                <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${s.screening_type} screening`}
                  onClick={() => del.mutate(s.id, { onError: (e) => toast.error(healthErrorMessage(e)) })}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end">
        <select className={selectClass} aria-label={t('wellbeing.nurse.screeningType')} value={f.screening_type}
          onChange={(e) => setF({ ...f, screening_type: e.target.value as ScreeningType })}>
          {SCREENING_TYPES.map((x) => <option key={x} value={x}>{t(`wellbeing.nurse.screeningType_${x}`)}</option>)}
        </select>
        <Input aria-label={t('wellbeing.nurse.screenedOn')} type="date" max={today} value={f.screened_on}
          onChange={(e) => setF({ ...f, screened_on: e.target.value })} />
        <select className={selectClass} aria-label={t('wellbeing.nurse.result')} value={f.result}
          onChange={(e) => setF({ ...f, result: e.target.value as ScreeningResult })}>
          {SCREENING_RESULTS.map((x) => <option key={x} value={x}>{t(`wellbeing.nurse.result_${x}`)}</option>)}
        </select>
        <Input aria-label={t('wellbeing.nurse.resultNote')} placeholder={t('wellbeing.nurse.resultNote')} maxLength={300}
          value={f.result_note} onChange={(e) => setF({ ...f, result_note: e.target.value })} />
        <Input aria-label={t('wellbeing.nurse.height')} placeholder={t('wellbeing.nurse.height')} inputMode="decimal"
          value={f.height_cm} onChange={(e) => setF({ ...f, height_cm: e.target.value })} />
        <Input aria-label={t('wellbeing.nurse.weight')} placeholder={t('wellbeing.nurse.weight')} inputMode="decimal"
          value={f.weight_kg} onChange={(e) => setF({ ...f, weight_kg: e.target.value })} />
        <Button type="button" onClick={() => void submit()} disabled={add.isPending}>{t('wellbeing.nurse.addScreening')}</Button>
      </div>
    </section>
  )
}
