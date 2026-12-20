/**
 * Header control to look at another academic year, and the banner that says you are doing so.
 * A past year is READ-ONLY (the API refuses changes): it is for looking back, not for editing. Choosing a year reloads
 * the page so every screen asks for that year from scratch; the choice is remembered per school in this browser.
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarClock } from 'lucide-react'
import { academicsService, type AcademicYear } from '../../services/api/academicsApi'
import { getViewingYear, setViewingYear } from '../../lib/academicYear'

const reload = () => window.location.reload()

export function AcademicYearSwitcher() {
  const { t } = useTranslation('common')
  const [years, setYears] = useState<AcademicYear[] | null>(null)
  const viewing = getViewingYear()

  useEffect(() => {
    let alive = true
    academicsService.getAcademicYears().then((res) => {
      if (!alive) {return}
      const list = res.results ?? []
      setYears(list)
      // a remembered year that no longer exists would show a banner for nothing: drop it
      if (viewing && !list.some((y) => y.id === viewing.id)) {
        setViewingYear(null)
        reload()
      }
    }).catch(() => undefined)
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!years || years.length < 2) {return null}
  const current = years.find((y) => y.is_current)
  const value = viewing?.id ?? current?.id ?? ''

  const choose = (id: string) => {
    const year = years.find((y) => y.id === id)
    if (!year || year.id === value) {return}
    setViewingYear(year.is_current ? null : { id: year.id, name: year.name })
    reload()
  }

  return (
    <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <CalendarClock className="w-4 h-4" aria-hidden />
      <span className="sr-only">{t('academicYear.label')}</span>
      <select value={value} onChange={(e) => choose(e.target.value)} aria-label={t('academicYear.label')}
        className="max-w-[10rem] rounded-lg border border-border bg-white px-2 py-1.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
        {years.map((y) => <option key={y.id} value={y.id}>{y.name}{y.is_current ? ` (${t('academicYear.current')})` : ''}</option>)}
      </select>
    </label>
  )
}

export function PastYearBanner() {
  const { t } = useTranslation('common')
  const viewing = getViewingYear()
  if (!viewing) {return null}
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 md:px-6" data-testid="past-year-banner">
      <span>{t('academicYear.viewing', { name: viewing.name })}</span>
      <button type="button" className="rounded-lg border border-amber-400 bg-white px-3 py-1 font-medium hover:bg-amber-100"
        onClick={() => { setViewingYear(null); reload() }}>{t('academicYear.back')}</button>
    </div>
  )
}
