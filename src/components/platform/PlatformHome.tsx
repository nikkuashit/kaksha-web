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
