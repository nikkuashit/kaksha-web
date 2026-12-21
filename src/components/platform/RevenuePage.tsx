/** Company console > Revenue: money received per month for a financial year, and what is still owed. */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { platformApi } from '../../services/api/platformApi'
import { saveBlob } from '../../lib/saveFile'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass } from './platformUi'

function years(): string[] {
  const now = new Date()
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return [start, start - 1, start - 2].map((y) => `${y}-${String(y + 1).slice(-2)}`)
}

export function RevenuePage() {
  const { t, i18n } = useTranslation('platform')
  const options = years()
  const [year, setYear] = useState(options[0])
  const { data, isError } = useQuery({ queryKey: ['platform', 'revenue', year], queryFn: () => platformApi.revenue(year), retry: false })
  const rupees = (v: string) => `₹${Number(v).toLocaleString(i18n.language, { minimumFractionDigits: 2 })}`
  const download = async () => {
    try {
      saveBlob(await platformApi.revenueCsv(year), `revenue-${year}.csv`)
    } catch {
      toast.error(t('revenue.failed'))
    }
  }
  return (
    <div className="space-y-5">
      <PageHeader title={t('revenue.title')} subtitle={t('revenue.subtitle')} actions={<button type="button" className={ghost} onClick={() => void download()}>{t('revenue.csv')}</button>} />
      <div className={`${card} max-w-xs`}>
        <Field id="rv-year" label={t('revenue.year')}>
          <select id="rv-year" className={inputClass} value={year} onChange={(e) => setYear(e.target.value)}>{options.map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </Field>
      </div>
      <ErrorLine message={isError ? t('revenue.loadError') : null} />
      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([['received', data.totals.received], ['gst', data.totals.gst_collected], ['outstanding', data.totals.outstanding], ['overdue', data.totals.overdue]] as const).map(([k, v]) => (
              <div key={k} className={card}><p className="text-sm text-muted-foreground">{t(`revenue.totals.${k}`)}</p><p className="mt-1 text-2xl font-bold" data-testid={`rv-${k}`}>{rupees(v)}</p></div>
            ))}
          </div>
          {data.totals.overdue_count > 0 && <p className="text-sm text-red-700">{t('revenue.overdueCount', { count: data.totals.overdue_count })}</p>}
          {data.months.length === 0 ? <p className="text-sm text-muted-foreground">{t('revenue.none')}</p> : (
            <div className="overflow-x-auto"><table className={`${card} w-full text-sm`} data-testid="rv-table">
              <thead><tr className="text-left text-muted-foreground"><th className="py-1">{t('revenue.month')}</th><th className="py-1 text-right">{t('revenue.invoices')}</th><th className="py-1 text-right">{t('invoices.taxable')}</th><th className="py-1 text-right">GST</th><th className="py-1 text-right">{t('invoices.total')}</th></tr></thead>
              <tbody>{data.months.map((m) => (
                <tr key={m.month} className="border-t border-border"><td className="py-1">{m.month}</td><td className="py-1 text-right">{m.invoices}</td><td className="py-1 text-right">{rupees(m.amount)}</td><td className="py-1 text-right">{rupees(m.tax)}</td><td className="py-1 text-right font-medium">{rupees(m.total)}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </>
      )}
    </div>
  )
}
