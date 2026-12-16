import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { ErrorState } from '../ui/error-state'
import { formatINR } from '../../lib/format'
import { useGroupBilling } from '../../hooks/useGroups'
import type { GroupId } from '../../services/api/groupsApi'
import { StatusChip } from './StatusChip'

export function BillingTab({ groupId }: { groupId: GroupId }) {
  const { t } = useTranslation('groups')
  const { data, isLoading, isError, refetch } = useGroupBilling(groupId)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12" role="status" aria-label={t('loading')}>
        <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden />
      </div>
    )
  }
  if (isError || !data) {
    return (
      <ErrorState
        title={t('billing.errorTitle')}
        description={t('error.description')}
        onRetry={() => void refetch()}
        retryLabel={t('retry')}
      />
    )
  }
  if (data.schools.length === 0) {
    return <p className="text-muted-foreground py-8 text-center">{t('billing.empty')}</p>
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t('billing.intro')}</p>
      <div className="bg-white rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm min-w-[46rem]">
          <caption className="sr-only">{t('billing.caption')}</caption>
          <thead className="bg-muted/30">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-semibold">{t('billing.col.school')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.students')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.price')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.addons')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.subtotal')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.gst')}</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">{t('billing.col.total')}</th>
              <th scope="col" className="px-3 py-2 text-left font-semibold">{t('billing.col.status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.schools.map((r) => (
              <tr key={r.slug}>
                <th scope="row" className="px-3 py-3 text-left font-medium">{r.name}</th>
                <td className="px-3 py-3 text-right">{r.student_count}</td>
                <td className="px-3 py-3 text-right">
                  {formatINR(r.price_per_student)}
                  {r.custom_price && <span className="ml-1 text-xs text-muted-foreground">({t('billing.customPrice')})</span>}
                </td>
                <td className="px-3 py-3 text-right">{formatINR(r.addons_amount, { decimals: true })}</td>
                <td className="px-3 py-3 text-right">{formatINR(r.subtotal)}</td>
                <td className="px-3 py-3 text-right">{formatINR(r.gst_amount)}</td>
                <td className="px-3 py-3 text-right">{formatINR(r.calculated_total)}</td>
                <td className="px-3 py-3"><StatusChip status={r.subscription_status} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-muted/30 font-semibold" data-testid="billing-total">
            <tr>
              <th scope="row" className="px-3 py-3 text-left">{t('billing.groupTotal')}</th>
              <td className="px-3 py-3 text-right">{data.total.student_count}</td>
              <td className="px-3 py-3" />
              <td className="px-3 py-3 text-right">{formatINR(data.total.addons_amount, { decimals: true })}</td>
              <td className="px-3 py-3 text-right">{formatINR(data.total.subtotal)}</td>
              <td className="px-3 py-3 text-right">{formatINR(data.total.gst_amount)}</td>
              <td className="px-3 py-3 text-right">{formatINR(data.total.calculated_total)}</td>
              <td className="px-3 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{t('billing.note', { amount: formatINR(data.total.amount_payable) })}</p>
    </div>
  )
}
