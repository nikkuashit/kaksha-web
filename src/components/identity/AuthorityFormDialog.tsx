import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../groups/Modal'
import { AUTHORITY_USES, type Authority, type AuthorityInput, type AuthorityUse } from '../../services/api/identityApi'

/** Uses that can be switched on today. ID cards are reserved for the next release. */
const SELECTABLE_USES: AuthorityUse[] = ['report_card', 'certificate', 'receipt']

interface AuthorityFormDialogProps {
  /** Existing authority when editing; undefined when adding. */
  authority?: Authority
  saving: boolean
  error?: string | null
  onSave: (input: AuthorityInput) => void
  onClose: () => void
}

export function AuthorityFormDialog({ authority, saving, error, onSave, onClose }: AuthorityFormDialogProps) {
  const { t } = useTranslation('identity')
  const [name, setName] = useState(authority?.name ?? '')
  const [designation, setDesignation] = useState(authority?.designation ?? '')
  const [uses, setUses] = useState<AuthorityUse[]>(authority?.uses ?? ['report_card'])
  const [isDefault, setIsDefault] = useState(authority?.is_default ?? false)
  const [touched, setTouched] = useState(false)

  const nameMissing = name.trim().length === 0
  const designationMissing = designation.trim().length === 0

  const toggle = (use: AuthorityUse) =>
    setUses((cur) => (cur.includes(use) ? cur.filter((u) => u !== use) : [...cur, use]))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (nameMissing || designationMissing) {
      return
    }
    onSave({ name: name.trim(), designation: designation.trim(), uses, is_default: isDefault })
  }

  const input =
    'w-full px-3 py-2 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50'

  return (
    <Modal
      title={authority ? t('authorities.form.editTitle') : t('authorities.form.addTitle')}
      description={t('authorities.form.description')}
      onClose={onClose}
      dismissible={!saving}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="authority-name" className="block text-sm font-medium mb-1">
            {t('authorities.form.name')}
          </label>
          <input
            id="authority-name"
            className={input}
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={touched && nameMissing ? true : undefined}
            aria-describedby={touched && nameMissing ? 'authority-name-error' : undefined}
            placeholder={t('authorities.form.namePlaceholder')}
          />
          {touched && nameMissing && (
            <p id="authority-name-error" role="alert" className="mt-1 text-sm text-destructive">
              {t('authorities.form.nameRequired')}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="authority-designation" className="block text-sm font-medium mb-1">
            {t('authorities.form.designation')}
          </label>
          <input
            id="authority-designation"
            className={input}
            value={designation}
            maxLength={120}
            onChange={(e) => setDesignation(e.target.value)}
            aria-invalid={touched && designationMissing ? true : undefined}
            aria-describedby={touched && designationMissing ? 'authority-designation-error' : undefined}
            placeholder={t('authorities.form.designationPlaceholder')}
          />
          {touched && designationMissing && (
            <p id="authority-designation-error" role="alert" className="mt-1 text-sm text-destructive">
              {t('authorities.form.designationRequired')}
            </p>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium mb-1">{t('authorities.form.usesLegend')}</legend>
          {AUTHORITY_USES.map((use) => {
            const selectable = SELECTABLE_USES.includes(use)
            const id = `authority-use-${use}`
            return (
              <label key={use} htmlFor={id} className={`flex items-center gap-3 min-h-[44px] sm:min-h-0 text-sm ${selectable ? '' : 'text-muted-foreground'}`}>
                <input
                  id={id}
                  type="checkbox"
                  className="w-4 h-4"
                  checked={uses.includes(use)}
                  disabled={!selectable}
                  onChange={() => toggle(use)}
                />
                <span>{t(`uses.${use}`)}</span>
                {!selectable && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted">{t('authorities.form.comingSoon')}</span>
                )}
              </label>
            )
          })}
        </fieldset>

        <label htmlFor="authority-default" className="flex items-start gap-3 min-h-[44px] sm:min-h-0 text-sm">
          <input
            id="authority-default"
            type="checkbox"
            className="w-4 h-4 mt-0.5"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
          />
          <span>
            {t('authorities.form.setDefault')}
            <span className="block text-xs text-muted-foreground">{t('authorities.form.setDefaultHelp')}</span>
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm disabled:opacity-50">
            {t('actions.cancel')}
          </button>
          <button type="submit" disabled={saving} className="px-4 min-h-[44px] sm:min-h-[36px] bg-primary text-primary-foreground rounded-lg text-sm font-medium disabled:opacity-50">
            {saving ? t('actions.saving') : t('actions.save')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
