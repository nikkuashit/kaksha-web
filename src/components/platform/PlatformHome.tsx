/** First page of the company console: the numbers your role may see, and what your role is for. */
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { platformApi, type Overview } from '../../services/api/platformApi'
import { card } from './platformUi'
import { dynamicKey } from '../../lib/dynamicKey'

const STATES = ['active', 'trial', 'suspended', 'cancelled', 'expired', 'none']

function Stat({ label, value, testId }: { label: string; value: string | number; testId: string }) {
  return (
    <div className={card}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground" data-testid={testId}>{value}</p>
    </div>
  )
}

function SchoolsBlock({ schools }: { schools: NonNullable<Overview['schools']> }) {
  const { t, i18n } = useTranslation('platform')
  const number = (n: number) => n.toLocaleString(i18n.language)
  return (
    <section className="space-y-3" aria-labelledby="ov-schools">
      <h2 id="ov-schools" className="text-base font-semibold text-foreground">{t('home.schools.title')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('home.schools.total')} value={number(schools.total)} testId="ov-total" />
        <Stat label={t('home.schools.students')} value={number(schools.students)} testId="ov-students" />
        <Stat label={t('home.schools.new')} value={number(schools.new_last_30_days)} testId="ov-new" />
        <Stat label={t('home.schools.active')} value={number(schools.active_schools)} testId="ov-active" />
      </div>
      <div className={card}>
        <p className="text-sm font-medium text-foreground">{t('home.schools.byState')}</p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm" data-testid="ov-states">
          {STATES.filter((s) => (schools.by_state[s] ?? 0) > 0).map((s) => (
            <li key={s} className="rounded-full bg-muted px-3 py-1">{t(dynamicKey(`home.schools.state.${s}`))}: {schools.by_state[s]}</li>
          ))}
        </ul>
      </div>
      {schools.trials_ending_soon.length > 0 && (
        <div className={card} data-testid="ov-trials">
          <p className="text-sm font-medium text-foreground">{t('home.schools.trialsEnding')}</p>
          <ul className="mt-2 divide-y divide-border">
            {schools.trials_ending_soon.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <Link to="/platform/schools/$id" params={{ id: s.id }} className="font-medium text-primary underline">{s.name}</Link>
                <span className="text-muted-foreground">{new Date(s.ends).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function TicketsBlock({ tickets }: { tickets: NonNullable<Overview['tickets']> }) {
  const { t } = useTranslation('platform')
  return (
    <section className="space-y-3" aria-labelledby="ov-tickets">
      <h2 id="ov-tickets" className="text-base font-semibold text-foreground">{t('home.tickets.title')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label={t('home.tickets.open')} value={tickets.open} testId="ov-t-open" />
        <Stat label={t('home.tickets.waiting')} value={tickets.waiting_for_school} testId="ov-t-wait" />
        <Stat label={t('home.tickets.unassigned')} value={tickets.unassigned} testId="ov-t-unassigned" />
        <Stat label={t('home.tickets.overdue')} value={tickets.overdue} testId="ov-t-overdue" />
        <Stat label={t('home.tickets.urgent')} value={tickets.urgent} testId="ov-t-urgent" />
      </div>
      <Link to="/platform/tickets" className="text-sm text-primary underline">{t('tickets.title')}</Link>
    </section>
  )
}

function UsageBlock({ usage }: { usage: NonNullable<Overview['usage']> }) {
  const { t } = useTranslation('platform')
  const channels = Object.entries(usage.by_channel)
  return (
    <section className="space-y-3" aria-labelledby="ov-usage">
      <h2 id="ov-usage" className="text-base font-semibold text-foreground">{t('home.usage.title', { period: usage.period })}</h2>
      <div className={card}>
        <p className="text-sm text-muted-foreground">{t('home.usage.cost')}</p>
        <p className="mt-1 text-2xl font-bold" data-testid="ov-cost">₹{usage.total_cost}</p>
        {channels.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t('home.usage.none')}</p> : (
          <ul className="mt-2 space-y-1 text-sm">
            {channels.map(([channel, v]) => <li key={channel}>{t(`home.usage.channel.${channel}`, { defaultValue: channel })}: {v.messages} · ₹{v.cost}</li>)}
          </ul>
        )}
      </div>
    </section>
  )
}

export function PlatformHome() {
  const { t } = useTranslation('platform')
  const { user } = useAuth()
  const { data: me, isError } = usePlatformMe()
  const { data: overview } = useQuery({ queryKey: ['platform', 'overview'], queryFn: () => platformApi.overview(), enabled: Boolean(me), retry: false })
  const name = user ? `${user.first_name} ${user.last_name}`.trim() || user.username : ''

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('home.title', { name })}</h1>
        {me && <p className="text-sm text-muted-foreground">{t('home.signedInAs', { role: t(`role.${me.role}`) })}</p>}
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('home.loadError')}</p>}
      {overview?.schools && <SchoolsBlock schools={overview.schools} />}
      {overview?.tickets && <TicketsBlock tickets={overview.tickets} />}
      {overview?.usage && <UsageBlock usage={overview.usage} />}
      {user?.role === 'super_admin' && (
        <section className={`${card} space-y-2`} aria-labelledby="platform-school-title">
          <h2 id="platform-school-title" className="text-base font-semibold text-foreground">{t('home.schoolConsole.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('home.schoolConsole.body')}</p>
          <Link to="/admin" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
            {t('home.schoolConsole.open')}
          </Link>
        </section>
      )}
      {me && (
        <section className={`${card} space-y-2`} aria-labelledby="platform-role-title">
          <h2 id="platform-role-title" className="text-base font-semibold text-foreground">{t('home.yourRole')}</h2>
          <p className="text-sm text-foreground" data-testid="role-area">{t(`home.areas.${me.role}`)}</p>
          <p className="text-sm text-muted-foreground">{t('home.privacy')}</p>
        </section>
      )}
    </div>
  )
}
