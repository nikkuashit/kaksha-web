/** First page of the company console: who you are here and what your role is for. */
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { usePlatformMe } from '../../hooks/usePlatformMe'

export function PlatformHome() {
  const { t } = useTranslation('platform')
  const { user } = useAuth()
  const { data: me, isError } = usePlatformMe()
  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('home.title', { name })}</h1>
        {me && <p className="text-sm text-muted-foreground">{t('home.signedInAs', { role: t(`role.${me.role}`) })}</p>}
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('home.loadError')}</p>}
      {user?.role === 'super_admin' && (
        <section className="rounded-xl border border-border bg-white p-5 space-y-2" aria-labelledby="platform-school-title">
          <h2 id="platform-school-title" className="text-base font-semibold text-foreground">{t('home.schoolConsole.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('home.schoolConsole.body')}</p>
          <a href="/admin" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
            {t('home.schoolConsole.open')}
          </a>
        </section>
      )}
      {me && (
        <section className="rounded-xl border border-border bg-white p-5 space-y-2" aria-labelledby="platform-role-title">
          <h2 id="platform-role-title" className="text-base font-semibold text-foreground">{t('home.yourRole')}</h2>
          <p className="text-sm text-foreground" data-testid="role-area">{t(`home.areas.${me.role}`)}</p>
          <p className="text-sm text-muted-foreground">{t('home.privacy')}</p>
          <p className="text-sm text-muted-foreground">{t('home.comingSoon')}</p>
        </section>
      )}
    </div>
  )
}
