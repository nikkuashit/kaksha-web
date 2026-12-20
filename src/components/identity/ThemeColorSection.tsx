import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Loader2, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useSaveThemeColor } from '../../hooks/useIdentity'
import { useBranding } from '../../lib/branding'
import { dynamicKey } from '../../lib/dynamicKey'
import {
  THEME_PRESETS,
  bestForeground,
  normalizeHex,
  themeColorProblem,
  type ThemeColorProblem,
} from '../../lib/themeColor'
import { serverMessage } from './serverMessage'
import { ThemePreview } from './ThemePreview'

/** The Kaksha navy used when the school has not chosen a colour (same as index.css). */
export const DEFAULT_THEME_COLOR = '#1e3a8a'

interface ThemeColorSectionProps {
  /** The saved theme colour, or null for the default. */
  savedColor: string | null
  canEdit: boolean
  logoUrl: string | null
}

/** Local check of what is typed: the problem (if any) and the parsed colour. */
function inspect(text: string): { parsed: string | null; problem: ThemeColorProblem | null } {
  const parsed = normalizeHex(text)
  if (!parsed) {
    return { parsed: null, problem: 'invalid' }
  }
  return { parsed, problem: themeColorProblem(parsed) }
}

/** Settings block: choose the school's theme colour with swatches, a picker or a hex code, with live previews. */
export function ThemeColorSection({ savedColor, canEdit, logoUrl }: ThemeColorSectionProps) {
  const { t } = useTranslation('identity')
  const { schoolName } = useBranding()
  const save = useSaveThemeColor()
  const ids = useId()
  const hexId = `${ids}-hex`
  const hintId = `${ids}-hint`
  const errorId = `${ids}-error`

  const [saved, setSaved] = useState<string | null>(savedColor)
  // The colour being edited; null means "the default".
  const [value, setValue] = useState<string | null>(savedColor)
  const [hexText, setHexText] = useState<string>(savedColor ?? DEFAULT_THEME_COLOR)
  const [touched, setTouched] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const { problem } = inspect(hexText)
  const typedDigits = hexText.replace('#', '').trim().length
  const showProblem = problem !== null && (touched || typedDigits >= 6)
  const dirty = value !== saved
  const busy = save.isPending

  const shown = value ?? DEFAULT_THEME_COLOR
  const foreground = bestForeground(shown)

  const choose = (hex: string) => {
    setValue(hex)
    setHexText(hex)
    setServerError(null)
  }

  const onHexChange = (raw: string) => {
    setHexText(raw)
    setServerError(null)
    const { parsed, problem: p } = inspect(raw)
    if (parsed && p === null) {
      setValue(parsed)
    }
  }

  const resetDraft = () => {
    setValue(null)
    setHexText(DEFAULT_THEME_COLOR)
    setTouched(false)
    setServerError(null)
  }

  const cancel = () => {
    setValue(saved)
    setHexText(saved ?? DEFAULT_THEME_COLOR)
    setTouched(false)
    setServerError(null)
  }

  const onSave = async () => {
    setServerError(null)
    try {
      const result = await save.mutateAsync(value)
      const now = result.theme_color === undefined ? value : result.theme_color
      setSaved(now)
      setValue(now)
      setHexText(now ?? DEFAULT_THEME_COLOR)
      setTouched(false)
      toast.success(t(now ? 'theme.saved' : 'theme.resetDone'))
    } catch (err) {
      setServerError(serverMessage(err) ?? t('theme.errors.saveFailed'))
    }
  }

  const problemText = problem ? t(`theme.errors.${problem}`) : null
  const errorText = serverError ?? (showProblem ? problemText : null)

  return (
    <div className="space-y-4" role="group" aria-labelledby={`${ids}-title`} data-testid="theme-color-section">
      <div>
        <h3 id={`${ids}-title`} className="text-sm font-semibold text-foreground">
          {t('theme.title')}
        </h3>
        <p className="text-sm text-muted-foreground">{t('theme.helper')}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t('theme.presetsLabel')}>
        {THEME_PRESETS.map((preset) => {
          const selected = value === preset.hex
          const name = t(dynamicKey(`theme.presets.${preset.id}`))
          return (
            <button
              key={preset.id}
              type="button"
              disabled={!canEdit || busy}
              aria-pressed={selected}
              aria-label={t('theme.swatchLabel', { name, hex: preset.hex.toUpperCase() })}
              title={name}
              onClick={() => choose(preset.hex)}
              data-testid={`theme-swatch-${preset.id}`}
              className={`w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring disabled:opacity-60 disabled:cursor-not-allowed ${
                selected ? 'border-foreground ring-2 ring-offset-2 ring-foreground/30' : 'border-transparent'
              }`}
              style={{ backgroundColor: preset.hex }}
            >
              {selected && <Check className="w-4 h-4" style={{ color: bestForeground(preset.hex) }} aria-hidden />}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <label htmlFor={`${ids}-picker`} className="block text-sm font-medium text-foreground">
            {t('theme.pickerLabel')}
          </label>
          <input
            id={`${ids}-picker`}
            type="color"
            value={shown}
            disabled={!canEdit || busy}
            onChange={(e) => choose(e.target.value.toLowerCase())}
            className="h-11 w-16 sm:h-9 sm:w-14 rounded border border-border bg-white p-0.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            data-testid="theme-color-picker"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={hexId} className="block text-sm font-medium text-foreground">
            {t('theme.hexLabel')}
          </label>
          <input
            id={hexId}
            type="text"
            value={hexText}
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            disabled={!canEdit || busy}
            onChange={(e) => onHexChange(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showProblem || serverError !== null}
            aria-describedby={`${hintId}${errorText ? ` ${errorId}` : ''}`}
            className="w-32 px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border bg-background font-mono text-sm uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={busy || value === null}
            onClick={resetDraft}
            className="inline-flex items-center gap-2 px-3 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" aria-hidden /> {t('theme.reset')}
          </button>
        )}
      </div>
      <p id={hintId} className="text-xs text-muted-foreground">
        {value === null ? t('theme.usingDefault') : t('theme.hexHint')}
      </p>
      {errorText && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {errorText}
        </p>
      )}

      <ThemePreview color={shown} foreground={foreground} schoolName={schoolName} logoUrl={logoUrl} />
      {dirty && <p className="text-xs text-muted-foreground">{t('theme.unsaved')}</p>}

      {canEdit && dirty && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || problem !== null}
            onClick={() => void onSave()}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] sm:min-h-[36px] rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
            {busy ? t('actions.saving') : t('actions.save')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={cancel}
            className="px-4 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border text-sm hover:bg-muted disabled:opacity-50"
          >
            {t('actions.cancel')}
          </button>
        </div>
      )}
    </div>
  )
}
