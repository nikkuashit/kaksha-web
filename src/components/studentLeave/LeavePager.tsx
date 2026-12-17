import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

export function LeavePager({ page, count, pageSize, onPage }: { page: number; count: number; pageSize: number; onPage: (p: number) => void }) {
  const { t } = useTranslation('studentLeave')
  const total = Math.max(1, Math.ceil(count / pageSize))
  if (total <= 1) {return null}
  return (
    <nav className="flex items-center justify-between gap-2" aria-label={t('pagination.page', { page, total })}>
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t('pagination.previous')}</Button>
      <span className="text-sm text-muted-foreground">{t('pagination.page', { page, total })}</span>
      <Button variant="outline" size="sm" disabled={page >= total} onClick={() => onPage(page + 1)}>{t('pagination.next')}</Button>
    </nav>
  )
}
