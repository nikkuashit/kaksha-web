import { useTranslation } from 'react-i18next'
import { formatINR } from '../../lib/format'
import type { Quote, QuoteLine } from '../../services/api/pricingApi'

const money = (n: number) => formatINR(n, { decimals: true })

function percent(rate: number): string {
  return String(Math.round(rate * 10000) / 100)
}

/** Itemised quote: one row per line, then subtotal, total and the amount payable. */
export function QuoteBreakdown({ quote, className }: { quote: Quote; className?: string }) {
  const { t } = useTranslation('pricing')

  const labelFor = (line: QuoteLine): string => {
    switch (line.kind) {
      case 'base': return t('quote.base')
      case 'module': return t('quote.module', { label: line.label })
      case 'notification_tier': return t('quote.tier', { label: line.label })
      case 'custom_rate': return t('quote.custom')
      case 'overage': return t(`quote.overage.${line.key}`, { defaultValue: line.label })
      case 'annual_discount': return t('quote.annualDiscount', { percent: line.quantity ?? 0 })
      case 'minimum_adjustment': return t('quote.minimum')
      case 'gst':
        return line.capped && quote.gst_cap !== null
          ? t('quote.gstCapped', { percent: percent(quote.gst_rate), cap: money(quote.gst_cap) })
          : t('quote.gst', { percent: percent(quote.gst_rate) })
      case 'rounding': return t('quote.rounding')
      default: return line.label
    }
  }

  const charged = quote.lines.filter((l) => l.kind !== 'gst' && l.kind !== 'rounding')
  const tail = quote.lines.filter((l) => l.kind === 'gst' || l.kind === 'rounding')
  const showQty = (l: QuoteLine) => l.kind !== 'annual_discount' && l.kind !== 'minimum_adjustment' && l.quantity !== null

  return (
    <div className={className} data-testid="quote-breakdown">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('quote.caption')}</caption>
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th scope="col" className="py-1 pr-2 font-medium">{t('quote.item')}</th>
              <th scope="col" className="py-1 px-2 text-right font-medium">{t('quote.qty')}</th>
              <th scope="col" className="py-1 px-2 text-right font-medium">{t('quote.rate')}</th>
              <th scope="col" className="py-1 pl-2 text-right font-medium">{t('quote.amount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {charged.map((l) => (
              <tr key={`${l.kind}-${l.key}`} data-line={l.kind}>
                <th scope="row" className="py-1.5 pr-2 text-left font-normal">{labelFor(l)}</th>
                <td className="py-1.5 px-2 text-right tabular-nums">{showQty(l) ? l.quantity : ''}</td>
                <td className="py-1.5 px-2 text-right tabular-nums">{l.unit_price !== null && l.kind !== 'annual_discount' ? money(l.unit_price) : ''}</td>
                <td className="py-1.5 pl-2 text-right tabular-nums">{money(l.amount)}</td>
              </tr>
            ))}
            <tr className="font-medium">
              <th scope="row" className="py-1.5 pr-2 text-left">{t('quote.subtotal')}</th>
              <td /><td />
              <td className="py-1.5 pl-2 text-right tabular-nums" data-testid="quote-subtotal">{money(quote.subtotal)}</td>
            </tr>
            {tail.map((l) => (
              <tr key={`${l.kind}-${l.key}`} data-line={l.kind}>
                <th scope="row" className="py-1.5 pr-2 text-left font-normal">{labelFor(l)}</th>
                <td /><td />
                <td className="py-1.5 pl-2 text-right tabular-nums">{money(l.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border font-semibold">
              <th scope="row" className="py-2 pr-2 text-left">
                {t('quote.total')}{' '}
                <span className="text-xs font-normal text-muted-foreground">({t('quote.perMonth')})</span>
              </th>
              <td /><td />
              <td className="py-2 pl-2 text-right tabular-nums" data-testid="quote-total">{money(quote.total)}</td>
            </tr>
            {quote.annual_equivalent !== undefined && (
              <tr className="text-muted-foreground">
                <th scope="row" className="py-1 pr-2 text-left font-normal">{t('quote.annualEquivalent')}</th>
                <td /><td />
                <td className="py-1 pl-2 text-right tabular-nums">{money(quote.annual_equivalent)}</td>
              </tr>
            )}
            <tr className="text-muted-foreground">
              <th scope="row" className="py-1 pr-2 text-left font-normal">{t('quote.wouldPay')}</th>
              <td /><td />
              <td className="py-1 pl-2 text-right tabular-nums" data-testid="quote-would-pay">{money(quote.would_be_payable)}</td>
            </tr>
            <tr className="font-semibold">
              <th scope="row" className="py-1 pr-2 text-left">{t('quote.payable')}</th>
              <td /><td />
              <td className="py-1 pl-2 text-right tabular-nums text-green-700" data-testid="quote-payable">{money(quote.amount_payable)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground" role="note">
        {quote.billing_enforced ? t('quote.enforced') : t('quote.notEnforced')}
      </p>
      {quote.notes.includes('custom_price_replaces_base_modules_tier') && (
        <p className="mt-1 text-xs text-muted-foreground">{t('quote.customNote')}</p>
      )}
      {quote.notes.includes('notification_tier_ignored_module_off') && (
        <p className="mt-1 text-xs text-muted-foreground">{t('quote.tierIgnored')}</p>
      )}
    </div>
  )
}
