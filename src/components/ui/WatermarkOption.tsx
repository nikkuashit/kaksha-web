/** "Mark as draft" checkbox with an editable stamp text, for PDF downloads. */
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { WatermarkValue } from '../../lib/watermark'

interface Props {
  value: WatermarkValue
  onChange: (next: WatermarkValue) => void
  disabled?: boolean
}

export function WatermarkOption({ value, onChange, disabled }: Props) {
  const { t } = useTranslation('common')
  const id = useId()
  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-on`} className="flex items-center gap-2 text-sm text-foreground">
        <input id={`${id}-on`} type="checkbox" checked={value.enabled} disabled={disabled} onChange={(e) => onChange({ ...value, enabled: e.target.checked })} />
        {t('watermark.label')}
      </label>
      {value.enabled && (
        <div>
          <label htmlFor={`${id}-text`} className="mb-1 block text-xs text-muted-foreground">{t('watermark.text')}</label>
          <input id={`${id}-text`} maxLength={60} disabled={disabled} value={value.text} onChange={(e) => onChange({ ...value, text: e.target.value })}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
          <p className="mt-1 text-xs text-muted-foreground">{t('watermark.help')}</p>
        </div>
      )}
    </div>
  )
}
