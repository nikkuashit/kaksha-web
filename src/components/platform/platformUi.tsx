/** Small building blocks shared by the company console screens. */
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export const inputClass = 'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
export const primary = 'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
export const ghost = 'rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
export const card = 'rounded-xl border border-border bg-white p-5'

export function Field({ id, label, children, help }: { id: string; label: string; children: ReactNode; help?: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">{label}</label>
      {children}
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {subtitle && <p className="max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </header>
  )
}

/** Previous / next for a paged list (the API's PageNumberPagination). */
export function Pager({ page, count, pageSize, onPage }: { page: number; count: number; pageSize: number; onPage: (p: number) => void }) {
  const { t } = useTranslation('platform')
  const last = Math.max(1, Math.ceil(count / pageSize))
  if (last <= 1) {
    return null
  }
  return (
    <nav className="flex items-center justify-between gap-3 text-sm" aria-label={t('common.pages')}>
      <button type="button" className={ghost} disabled={page <= 1} onClick={() => onPage(page - 1)}>{t('common.previous')}</button>
      <span className="text-muted-foreground">{t('common.pageOf', { page, last })}</span>
      <button type="button" className={ghost} disabled={page >= last} onClick={() => onPage(page + 1)}>{t('common.next')}</button>
    </nav>
  )
}

export function ErrorLine({ message }: { message: string | null }) {
  return message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null
}
