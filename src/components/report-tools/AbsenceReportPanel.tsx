/**
 * Absentee and chronic-absence report: absent days, streaks and attendance % per student for a
 * date range, a chronic threshold (query param, default from the school setting) and exports.
 * The API derives each student-day the same way in daily and period mode.
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { useAuth } from '@/contexts/AuthContext'
import { academicsService, type Section } from '@/services/api/academicsApi'
import { toLocalIso, todayIso } from '@/lib/attendanceDates'
import { dynamicKey } from '../../lib/dynamicKey'
import {
  reportToolsError, type AbsenceFilters,
} from '@/services/api/reportToolsApi'
import {
  useAbsenceReport, useAbsenceSettings, useExportAbsence, useSaveAbsenceSettings,
} from '@/hooks/useReportTools'
import { ExportControls } from './ExportControls'

const field = 'px-3 py-2 border border-border rounded-lg text-sm bg-white'
const DEFAULT_RANGE_DAYS = 30

const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return toLocalIso(d)
}

interface Form {
  date_from: string
  date_to: string
  section: string
  threshold_percent: string
  threshold_days: string
  chronic_only: boolean
}

const blank = (): Form => ({
  date_from: daysAgo(DEFAULT_RANGE_DAYS), date_to: todayIso(), section: '',
  threshold_percent: '', threshold_days: '', chronic_only: false,
})

const toFilters = (f: Form): AbsenceFilters => ({
  date_from: f.date_from, date_to: f.date_to, section: f.section,
  threshold_percent: f.threshold_percent, threshold_days: f.threshold_days, chronic_only: f.chronic_only,
})

function SchoolSetting() {
  const { t } = useTranslation(['reportTools', 'common'])
  const settings = useAbsenceSettings()
  const save = useSaveAbsenceSettings()
  const [pct, setPct] = useState('')
  const [days, setDays] = useState('')
  const [minDays, setMinDays] = useState('')
  useEffect(() => {
    if (settings.data) {
      setPct(String(Number(settings.data.chronic_percent)))
      setDays(String(settings.data.chronic_days))
      setMinDays(String(settings.data.min_marked_days))
    }
  }, [settings.data])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await save.mutateAsync({ chronic_percent: pct, chronic_days: Number(days), min_marked_days: Number(minDays) })
      toast.success(t('absence.settingsSaved'))
    } catch (err) {
      toast.error(reportToolsError(err))
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="bg-white rounded-lg border border-border p-4 flex flex-wrap items-end gap-4">
      <p className="w-full text-sm font-medium">{t('absence.schoolSetting')}</p>
      <div>
        <label htmlFor="set-pct" className="block text-sm mb-1.5">{t('absence.percent')}</label>
        <input id="set-pct" type="number" min={0} max={100} step="0.5" value={pct} onChange={(e) => setPct(e.target.value)} className={`${field} w-28`} />
      </div>
      <div>
        <label htmlFor="set-days" className="block text-sm mb-1.5">{t('absence.days')}</label>
        <input id="set-days" type="number" min={0} value={days} onChange={(e) => setDays(e.target.value)} className={`${field} w-28`} />
      </div>
      <div>
        <label htmlFor="set-min" className="block text-sm mb-1.5">{t('absence.minDays')}</label>
        <input id="set-min" type="number" min={0} value={minDays} onChange={(e) => setMinDays(e.target.value)} className={`${field} w-28`} />
      </div>
      <Button type="submit" size="sm" disabled={save.isPending || settings.isLoading}>{t('common:save')}</Button>
      <p className="w-full text-xs text-muted-foreground">{t('absence.settingHelp')}</p>
    </form>
  )
}

export function AbsenceReportPanel() {
  const { t } = useTranslation(['reportTools', 'common'])
  const { user } = useAuth()
  const isAdmin = user?.role === 'school_admin' || user?.role === 'super_admin'
  const [form, setForm] = useState<Form>(blank)
  const [applied, setApplied] = useState<Form>(form)
  const [sections, setSections] = useState<Section[]>([])
  const report = useAbsenceReport(toFilters(applied))
  const exporter = useExportAbsence()

  useEffect(() => {
    academicsService.getSections({ is_active: true }).then((r) => setSections(r.results)).catch(() => undefined)
  }, [])

  const data = report.data
  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => { e.preventDefault(); setApplied(form) }}
        className="bg-white rounded-lg border border-border p-4 flex flex-wrap items-end gap-4"
      >
        <div>
          <label htmlFor="ab-from" className="block text-sm font-medium mb-1.5">{t('absence.from')}</label>
          <input id="ab-from" type="date" value={form.date_from} onChange={(e) => setForm({ ...form, date_from: e.target.value })} className={field} />
        </div>
        <div>
          <label htmlFor="ab-to" className="block text-sm font-medium mb-1.5">{t('absence.to')}</label>
          <input id="ab-to" type="date" value={form.date_to} max={todayIso()} onChange={(e) => setForm({ ...form, date_to: e.target.value })} className={field} />
        </div>
        <div>
          <label htmlFor="ab-section" className="block text-sm font-medium mb-1.5">{t('absence.section')}</label>
          <select id="ab-section" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} className={field}>
            <option value="">{t('absence.allSections')}</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ab-pct" className="block text-sm font-medium mb-1.5">{t('absence.percent')}</label>
          <input id="ab-pct" type="number" min={0} max={100} placeholder={data ? String(data.threshold.percent) : ''} value={form.threshold_percent} onChange={(e) => setForm({ ...form, threshold_percent: e.target.value })} className={`${field} w-28`} />
        </div>
        <div>
          <label htmlFor="ab-days" className="block text-sm font-medium mb-1.5">{t('absence.days')}</label>
          <input id="ab-days" type="number" min={0} placeholder={data ? String(data.threshold.days) : ''} value={form.threshold_days} onChange={(e) => setForm({ ...form, threshold_days: e.target.value })} className={`${field} w-28`} />
        </div>
        <label className="flex items-center gap-2 text-sm pb-2">
          <input type="checkbox" checked={form.chronic_only} onChange={(e) => setForm({ ...form, chronic_only: e.target.checked })} />
          {t('absence.chronicOnly')}
        </label>
        <Button type="submit" size="sm">{t('absence.apply')}</Button>
      </form>

      {isAdmin && <SchoolSetting />}

      {report.isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t('common:loading')}</p>}
      {report.isError && <ErrorState description={reportToolsError(report.error)} onRetry={() => void report.refetch()} retryLabel={t('common:retry')} />}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="absence-summary">
            <Summary label={t('absence.students')} value={data.summary.students} />
            <Summary label={t('absence.chronicCount')} value={data.summary.chronic_count} warn={data.summary.chronic_count > 0} />
            <Summary label={t('absence.avgAttendance')} value={data.summary.average_attendance_percent === null ? '-' : `${data.summary.average_attendance_percent}%`} />
            <Summary label={t('absence.totalAbsent')} value={data.summary.total_absent_days} />
          </div>
          <p className="text-xs text-muted-foreground">
            {t('absence.rule', { percent: data.threshold.percent, days: data.threshold.days, min: data.threshold.min_days })}
          </p>
          <ExportControls
            disabled={data.results.length === 0 || exporter.isPending}
            onExport={(format, watermark) => exporter.mutateAsync({ format, filters: toFilters(applied), watermark })}
          />
          <div className="bg-white rounded-lg border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  {['student', 'section', 'marked', 'absent', 'attendance', 'streak', 'currentStreak'].map((k) => (
                    <th key={k} scope="col" className="px-3 py-2 font-medium">{t(dynamicKey(`absence.col.${k}`))}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.results.length === 0 && (
                  <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">{t('absence.none')}</td></tr>
                )}
                {data.results.map((r) => (
                  <tr key={r.student_id} className="border-t border-border">
                    <td className="px-3 py-2">
                      {r.name}
                      <span className="block text-xs text-muted-foreground">{r.admission_number}</span>
                      {r.is_chronic && (
                        <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />{t('absence.chronic')}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">{r.section}</td>
                    <td className="px-3 py-2">{r.marked_days}</td>
                    <td className="px-3 py-2">{r.absent_days}</td>
                    <td className="px-3 py-2">{r.attendance_percent === null ? '-' : `${r.attendance_percent}%`}</td>
                    <td className="px-3 py-2">
                      {r.longest_streak}
                      {r.longest_streak > 1 && <span className="block text-xs text-muted-foreground">{r.longest_streak_from} - {r.longest_streak_to}</span>}
                    </td>
                    <td className="px-3 py-2">{r.current_streak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function Summary({ label, value, warn }: { label: string; value: number | string; warn?: boolean }) {
  return (
    <div className={`rounded-lg border border-border bg-white p-3 ${warn ? 'border-l-4 border-l-red-500' : ''}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  )
}
