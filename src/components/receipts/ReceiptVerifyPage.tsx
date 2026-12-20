import { formatMoney } from '@/lib/format'
/** Public page behind the QR code on a fee receipt. No login. */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Loader2, ShieldAlert, WifiOff } from 'lucide-react'
import { LanguageSwitcher } from '../atoms/LanguageSwitcher'
import { checkReceipt, type ReceiptCheck } from '../../services/api/receiptVerifyApi'

export function ReceiptVerifyPage({ number, code }: { number: string; code: string }) {
  const { t, i18n } = useTranslation('receiptVerify')
  const [result, setResult] = useState<ReceiptCheck | null>(null)

  useEffect(() => {
    let alive = true
    setResult(null)
    void checkReceipt(number, code).then((r) => { if (alive) { setResult(r) } })
    return () => { alive = false }
  }, [number, code])

  const receipt = result?.state === 'valid' ? result.receipt : null
  const rows: [string, string][] = receipt
    ? [
        [t('valid.school'), receipt.school_name],
        [t('valid.number'), receipt.receipt_number],
        [t('valid.amount'), formatMoney(receipt.amount, { decimals: true })],
        [t('valid.date'), new Date(receipt.date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })],
        [t('valid.student'), receipt.student],
        ...(receipt.fee_type ? [[t('valid.feeType'), receipt.fee_type] as [string, string]] : []),
        [t('valid.method'), receipt.method],
      ]
    : []

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col" data-testid="receipt-verify-page">
      <header className="flex items-center justify-between px-4 py-3">
        <span className="text-lg font-bold text-primary">Kaksha</span>
        <LanguageSwitcher />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pb-10" aria-live="polite">
        <div className="w-full max-w-md bg-white rounded-2xl border border-border shadow-sm p-6 sm:p-8 space-y-5">
          {result === null && (
            <div role="status" aria-label={t('loading')} className="py-8 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden />
            </div>
          )}
          {receipt && (
            <div className="space-y-4" data-testid="receipt-valid">
              <div className="text-center space-y-2">
                <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" aria-hidden />
                <h1 className="text-2xl font-bold">{t('valid.title')}</h1>
                <p className="text-muted-foreground">{t('valid.body', { school: receipt.school_name })}</p>
              </div>
              <dl className="divide-y divide-border rounded-lg border border-border">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-3 py-2 text-sm">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium text-right">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-muted-foreground text-center">{t('privacy')}</p>
            </div>
          )}
          {result?.state === 'invalid' && (
            <div className="space-y-3 text-center" data-testid="receipt-invalid">
              <ShieldAlert className="w-14 h-14 text-red-600 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('invalid.title')}</h1>
              <p className="text-muted-foreground">{t('invalid.body')}</p>
            </div>
          )}
          {result?.state === 'error' && (
            <div className="space-y-3 text-center" data-testid="receipt-error">
              <WifiOff className="w-14 h-14 text-amber-600 mx-auto" aria-hidden />
              <h1 className="text-2xl font-bold">{t('error.title')}</h1>
              <p className="text-muted-foreground">{t('error.body')}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
