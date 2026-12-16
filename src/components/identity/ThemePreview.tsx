import { useTranslation } from 'react-i18next'
import { LayoutDashboard, Users } from 'lucide-react'

interface ThemePreviewProps {
  /** The colour being previewed ('#rrggbb'). */
  color: string
  /** Text colour that reads on `color`. */
  foreground: string
  schoolName: string
  logoUrl: string | null
}

const GREY = '#d1d5db'
const LIGHT_GREY = '#e5e7eb'

function SchoolMark({ logoUrl, schoolName, foreground }: ThemePreviewProps) {
  if (logoUrl) {
    return <img src={logoUrl} alt="" className="w-7 h-7 rounded bg-white object-contain flex-shrink-0" />
  }
  return (
    <span
      className="w-7 h-7 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 border"
      style={{ color: foreground, borderColor: foreground }}
     
    >
      {schoolName.trim().charAt(0).toUpperCase() || 'K'}
    </span>
  )
}

/** Small ID card: header band in the theme colour, photo placeholder, name lines. Pure HTML/SVG. */
function IdCardMock(props: ThemePreviewProps) {
  const { color, foreground, schoolName } = props
  return (
    <div
      className="w-44 rounded-lg border bg-white shadow-sm overflow-hidden flex-shrink-0"
      style={{ borderColor: LIGHT_GREY }}
      data-testid="theme-preview-idcard"
    >
      <div
        className="flex items-center gap-2 px-2 py-1.5"
        style={{ backgroundColor: color, color: foreground }}
        data-testid="theme-preview-idcard-header"
      >
        <SchoolMark {...props} />
        <span className="text-[11px] font-semibold leading-tight truncate">{schoolName}</span>
      </div>
      <div className="flex gap-2 p-2">
        <svg viewBox="0 0 40 48" className="w-12 h-14 rounded flex-shrink-0" style={{ backgroundColor: LIGHT_GREY }} focusable="false">
          <circle cx="20" cy="18" r="8" fill={GREY} />
          <path d="M4 48c0-10 7-16 16-16s16 6 16 16z" fill={GREY} />
        </svg>
        <div className="flex-1 space-y-1.5 pt-1" aria-hidden>
          <div className="h-2 rounded" style={{ backgroundColor: '#9ca3af', width: '85%' }} />
          <div className="h-1.5 rounded" style={{ backgroundColor: GREY, width: '60%' }} />
          <div className="h-1.5 rounded" style={{ backgroundColor: GREY, width: '70%' }} />
        </div>
      </div>
      <div className="h-1" style={{ backgroundColor: color }} />
    </div>
  )
}

/** Small certificate: coloured border, heading, rule lines and a seal accent. */
function CertificateMock({ color, schoolName }: ThemePreviewProps) {
  const { t } = useTranslation('identity')
  return (
    <div
      className="w-56 aspect-[4/3] bg-white p-1.5 shadow-sm flex-shrink-0"
      style={{ border: `3px solid ${color}` }}
      data-testid="theme-preview-certificate"
    >
      <div className="h-full w-full flex flex-col items-center justify-between px-3 py-2" style={{ border: `1px solid ${color}` }}>
        <div className="text-center min-w-0 w-full">
          <p className="text-[9px] uppercase tracking-wider truncate" style={{ color: '#6b7280' }}>
            {schoolName}
          </p>
          <p className="text-sm font-semibold leading-tight" style={{ color }} data-testid="theme-preview-certificate-heading">
            {t('theme.preview.certificateTitle')}
          </p>
        </div>
        <div className="w-full space-y-1.5" aria-hidden>
          <div className="h-1 rounded mx-auto" style={{ backgroundColor: GREY, width: '80%' }} />
          <div className="h-1 rounded mx-auto" style={{ backgroundColor: GREY, width: '65%' }} />
          <div className="h-1 rounded mx-auto" style={{ backgroundColor: GREY, width: '72%' }} />
        </div>
        <div className="w-full flex items-end justify-between">
          <div className="w-14 border-t" style={{ borderColor: '#9ca3af' }} aria-hidden />
          <svg viewBox="0 0 32 32" className="w-8 h-8" focusable="false" data-testid="theme-preview-seal">
            <circle cx="16" cy="16" r="14" fill={color} />
            <circle cx="16" cy="16" r="10" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="2 2" />
          </svg>
          <div className="w-14 border-t" style={{ borderColor: '#9ca3af' }} aria-hidden />
        </div>
      </div>
    </div>
  )
}

/** Live previews of the theme colour: ID card, certificate, a button and a sidebar item. */
export function ThemePreview(props: ThemePreviewProps) {
  const { t } = useTranslation('identity')
  const { color, foreground } = props
  return (
    <div className="space-y-3" role="group" aria-label={t('theme.preview.title')} data-testid="theme-preview">
      <h4 className="text-sm font-semibold text-foreground">{t('theme.preview.title')}</h4>
      <div className="flex flex-wrap items-start gap-4">
        <figure className="space-y-1" aria-hidden>
          <IdCardMock {...props} />
          <figcaption className="text-xs text-muted-foreground">{t('theme.preview.idCard')}</figcaption>
        </figure>
        <figure className="space-y-1" aria-hidden>
          <CertificateMock {...props} />
          <figcaption className="text-xs text-muted-foreground">{t('theme.preview.certificate')}</figcaption>
        </figure>
        <div className="space-y-3" aria-hidden>
          <div className="space-y-1">
            <span
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium shadow-sm"
              style={{ backgroundColor: color, color: foreground }}
              data-testid="theme-preview-button"
            >
              {t('theme.preview.button')}
            </span>
          </div>
          <div className="w-44 rounded-lg border border-border bg-white p-2 space-y-1" data-testid="theme-preview-sidebar">
            <span
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
              style={{ backgroundColor: color, color: foreground }}
              data-testid="theme-preview-sidebar-active"
            >
              <LayoutDashboard className="w-4 h-4" /> {t('theme.preview.sidebarActive')}
            </span>
            <span className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" /> {t('theme.preview.sidebarOther')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
