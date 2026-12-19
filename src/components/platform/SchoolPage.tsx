/** Company console > one school: plan, people, health, and what support may do (add-on switches, admin sign-in help). */
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { can, platformApi, type SchoolDetail } from '../../services/api/platformApi'
import { usePlatformMe } from '../../hooks/usePlatformMe'
import { serverMessage } from '../identity/serverMessage'
import { useConfirm } from '../ui/confirm-dialog'
import { TemporaryPassword } from './TemporaryPassword'
import { setLookIn } from '../../lib/lookIn'
import { ErrorLine, Field, PageHeader, card, ghost, inputClass, primary } from './platformUi'

const KEY = (id: string) => ['platform', 'school', id] as const

function LookIn({ school }: { school: SchoolDetail }) {
  const { t } = useTranslation('platform')
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const start = useMutation({
    mutationFn: () => platformApi.startLookIn(school.id, reason.trim()),
    onSuccess: (s) => {
      setLookIn({ slug: s.school.slug, name: s.school.name, reason: s.reason, expires: s.expires_at })
      window.location.assign('/admin')            // a fresh page load, so every screen reads under the school
    },
    onError: (err) => setProblem(serverMessage(err) ?? t('lookin.start.failed')),
  })
  if (!open) {
    return <button type="button" className={ghost} onClick={() => setOpen(true)}>{t('lookin.start.button')}</button>
  }
  return (
    <form className={`${card} w-full max-w-xl space-y-3`} aria-labelledby="lookin-title" onSubmit={(e) => { e.preventDefault(); setProblem(null); start.mutate() }}>
      <h2 id="lookin-title" className="text-base font-semibold">{t('lookin.start.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('lookin.start.body')}</p>
      <Field id="lookin-reason" label={t('lookin.start.reason')}>
        <textarea id="lookin-reason" rows={3} maxLength={500} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <ErrorLine message={problem} />
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={start.isPending || reason.trim().length < 10}>{start.isPending ? t('lookin.start.working') : t('lookin.start.go')}</button>
        <button type="button" className={ghost} onClick={() => setOpen(false)}>{t('lookin.start.cancel')}</button>
      </div>
    </form>
  )
}

function Features({ school }: { school: SchoolDetail }) {
  const { t } = useTranslation('platform')
  const qc = useQueryClient()
  const { data: me } = usePlatformMe()
  const editable = can(me, 'features.write')
  const change = useMutation({
    mutationFn: (body: Record<string, boolean | null>) => platformApi.setFeatures(school.id, body),
    onSuccess: () => { toast.success(t('school.saved')); void qc.invalidateQueries({ queryKey: KEY(school.id) }) },
    onError: (err) => toast.error(serverMessage(err) ?? t('school.failed')),
  })
  const features = school.features ?? {}
  const overrides = school.feature_overrides ?? {}
  return (
    <section className={`${card} space-y-3`} aria-labelledby="sc-features">
      <h2 id="sc-features" className="text-base font-semibold text-foreground">{t('school.features.title')}</h2>
      <p className="text-sm text-muted-foreground">{t('school.features.help')}</p>
      <ul className="divide-y divide-border">
        {Object.keys(features).map((key) => (
          <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid={`feature-${key}`}>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={features[key]} disabled={!editable || change.isPending}
                onChange={(e) => change.mutate({ [key]: e.target.checked })} />
              {t(`school.features.names.${key}`, { defaultValue: key })}
            </label>
            {key in overrides && (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {t('school.features.overridden')}
                {editable && <button type="button" className="underline" onClick={() => change.mutate({ [key]: null })}>{t('school.features.useDefault')}</button>}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SchoolPage({ id }: { id: string }) {
  const { t, i18n } = useTranslation('platform')
  const { data: me } = usePlatformMe()
  const { data: school, isError } = useQuery({ queryKey: KEY(id), queryFn: () => platformApi.school(id), retry: false })
  const { confirm, dialog } = useConfirm()
  const [secret, setSecret] = useState<{ username: string; password: string } | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const reset = useMutation({
    mutationFn: (userId: number) => platformApi.resetSchoolAdmin(id, userId),
    onSuccess: (out) => { setProblem(null); setSecret({ username: out.username, password: out.temporary_password }) },
    onError: (err) => setProblem(serverMessage(err) ?? t('school.failed')),
  })
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(i18n.language) : t('schools.never'))

  const askReset = async (userId: number, name: string) => {
    const ok = await confirm({
      title: t('school.admins.resetTitle', { name }), description: t('school.admins.resetBody'),
      confirmLabel: t('school.admins.reset'), cancelLabel: t('team.confirm.cancel'), destructive: true,
    })
    if (ok) { reset.mutate(userId) }
  }

  if (isError) {
    return <ErrorLine message={t('school.loadError')} />
  }
  if (!school) {
    return <p className="text-sm text-muted-foreground">{t('school.loading')}</p>
  }
  const sub = school.subscription
  return (
    <div className="space-y-5">
      <PageHeader title={school.name} subtitle={[school.city, school.state, school.slug].filter(Boolean).join(' · ')}
        actions={<div className="flex flex-wrap items-start gap-2">
          {can(me, 'lookin.request') && <LookIn school={school} />}
          <Link to="/platform/schools" className={ghost}>{t('school.back')}</Link>
        </div>} />
      {secret && <TemporaryPassword title={t('school.admins.newPassword', { username: secret.username })} username={secret.username} password={secret.password} onDone={() => setSecret(null)} />}

      <div className="grid gap-4 md:grid-cols-3">
        <section className={`${card} space-y-1`} aria-labelledby="sc-plan">
          <h2 id="sc-plan" className="text-base font-semibold">{t('school.plan.title')}</h2>
          {sub ? (
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.plan.plan')}</dt><dd data-testid="sc-plan-name">{sub.plan}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.plan.status')}</dt><dd>{t(`home.schools.state.${sub.status}`, { defaultValue: sub.status })}</dd></div>
              {sub.trial_end && <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.plan.trialEnds')}</dt><dd>{sub.trial_end}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.plan.renews')}</dt><dd>{sub.end}</dd></div>
            </dl>
          ) : <p className="text-sm text-muted-foreground">{t('school.plan.none')}</p>}
        </section>
        <section className={`${card} space-y-1`} aria-labelledby="sc-people">
          <h2 id="sc-people" className="text-base font-semibold">{t('school.people.title')}</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.people.students')}</dt><dd data-testid="sc-students">{school.counts.students}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.people.staff')}</dt><dd>{school.counts.staff}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.people.admins')}</dt><dd>{school.counts.admins}</dd></div>
          </dl>
          <p className="pt-1 text-xs text-muted-foreground">{t('school.people.note')}</p>
        </section>
        {school.health && (
          <section className={`${card} space-y-1`} aria-labelledby="sc-health">
            <h2 id="sc-health" className="text-base font-semibold">{t('school.health.title')}</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.health.alerts')}</dt><dd data-testid="sc-hub">{school.health.hub_enabled ? t('school.health.on') : t('school.health.off')}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.health.lastAdmin')}</dt><dd>{when(school.health.last_admin_login)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('school.health.neverSignedIn')}</dt><dd>{school.health.admins_never_signed_in}</dd></div>
            </dl>
          </section>
        )}
      </div>

      <section className={`${card} space-y-3`} aria-labelledby="sc-admins">
        <h2 id="sc-admins" className="text-base font-semibold">{t('school.admins.title')}</h2>
        <ErrorLine message={problem} />
        {school.admins.length === 0 && <p className="text-sm text-muted-foreground">{t('school.admins.none')}</p>}
        <ul className="divide-y divide-border">
          {school.admins.map((a) => (
            <li key={a.user_id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-testid="school-admin">
              <span className="text-sm">
                <span className="font-medium text-foreground">{a.name}</span> <span className="text-muted-foreground">({a.username})</span>
                <span className="block text-xs text-muted-foreground">{a.email} · {t('school.admins.lastLogin', { when: when(a.last_login) })}</span>
              </span>
              {can(me, 'users.reset_password') && (
                <button type="button" className={ghost} disabled={reset.isPending} onClick={() => void askReset(a.user_id, a.name)}>{t('school.admins.reset')}</button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {school.features && <Features school={school} />}
      {dialog}
    </div>
  )
}
