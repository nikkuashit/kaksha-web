import { useTranslation } from 'react-i18next'
import { useHubPolicies } from '../../hooks/useHub'
import { LoadError, LoadingBlock, SeverityChip } from './hubUi'
import { PolicyCard } from './PolicyCard'
import { dynamicKey } from '../../lib/dynamicKey'

export function HubPolicyTab({ canEdit }: { canEdit: boolean }) {
  const { t } = useTranslation('hub')
  const { data, isLoading, isError, refetch } = useHubPolicies()
  const rows = data ? [...data.results].sort((a, b) => b.severity - a.severity || a.label.localeCompare(b.label)) : []
  const meta = new Map((data?.catalog ?? []).map((c) => [c.event_type, c]))

  return (
    <div className="space-y-4">
      <section className="bg-white rounded-lg border border-border p-4 sm:p-6 space-y-3" aria-labelledby="hub-levels-heading">
        <h2 id="hub-levels-heading" className="text-lg font-semibold">{t('policy.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('policy.intro')}</p>
        <ul className="grid gap-2 sm:grid-cols-2 text-sm">
          {[1, 2, 3, 4, 5].map((n) => (
            <li key={n} className="flex items-start gap-2">
              <SeverityChip severity={n} />
              <span className="text-muted-foreground">{t(dynamicKey(`severity.meaning.${n}`))}</span>
            </li>
          ))}
        </ul>
        {!canEdit && <p className="text-sm text-muted-foreground">{t('readOnlyNote')}</p>}
      </section>
      {isLoading && <LoadingBlock label={t('loading')} />}
      {isError && <LoadError message={t('policy.loadError')} onRetry={() => void refetch()} />}
      {data && rows.length === 0 && <p className="text-sm text-muted-foreground">{t('policy.empty')}</p>}
      {rows.map((row) => {
        const m = meta.get(row.event_type)
        if (!m) {return null}
        return (
          <PolicyCard
            key={`${row.event_type}:${JSON.stringify([row.ladder, row.enabled, row.calls_allowed])}`}
            row={row}
            meta={m}
            canEdit={canEdit}
          />
        )
      })}
    </div>
  )
}
