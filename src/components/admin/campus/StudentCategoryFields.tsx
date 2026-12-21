/**
 * Admission category + RTE fields. Controlled: the parent form keeps the value
 * and saves it with `welfareApi.saveCategory` once the student exists.
 */
import { useTranslation } from 'react-i18next'
import { ADMISSION_CATEGORIES, categoryError, type StudentCategory } from '../../../services/api/welfareApi'
import { Field } from './campusUi'
import { inputClass } from './campusUtils'
import { dynamicKey } from '../../../lib/dynamicKey'

export type CategoryValue = Omit<StudentCategory, 'student' | 'id'>

interface Props {
  value: CategoryValue
  onChange: (value: CategoryValue) => void
}

export function StudentCategoryFields({ value, onChange }: Props) {
  const { t } = useTranslation('campus')
  const error = categoryError(value)
  const set = (patch: Partial<CategoryValue>) => {
    const next = { ...value, ...patch }
    if (patch.category === 'rte') {next.is_rte = true}
    onChange(next)
  }
  const showRte = value.category === 'rte' || value.is_rte
  return (
    <fieldset className="space-y-3 rounded-lg border border-border p-4 bg-card" data-testid="student-category-fields">
      <legend className="px-1 text-sm font-semibold text-foreground">{t('category.title')}</legend>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label={t('category.category')}>
          <select
            className={inputClass}
            value={value.category}
            onChange={(e) => set({ category: e.target.value as CategoryValue['category'] })}
          >
            {ADMISSION_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t(`category.${c}`)}</option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm mt-6">
          <input
            type="checkbox"
            checked={value.is_rte}
            disabled={value.category === 'rte'}
            onChange={(e) => set({ is_rte: e.target.checked })}
          />
          {t('category.isRte')}
        </label>
      </div>
      {showRte && (
        <Field label={t('category.rteReference')}>
          <input
            className={inputClass}
            value={value.rte_reference_no}
            onChange={(e) => set({ rte_reference_no: e.target.value })}
            maxLength={60}
          />
        </Field>
      )}
      <Field label={t('category.remarks')}>
        <input className={inputClass} value={value.remarks} onChange={(e) => set({ remarks: e.target.value })} maxLength={255} />
      </Field>
      {error && <p role="alert" className="text-sm text-red-600">{t(dynamicKey(`category.${error}`))}</p>}
    </fieldset>
  )
}
