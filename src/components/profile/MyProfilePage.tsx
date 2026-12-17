/**
 * My profile: the signed-in user's own name, mobile number and password.
 * The mobile number matters: Alerts & reminders sends its test message to it, and call reminders for staff use it.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { profileApi, type MyProfile } from '../../services/api/profileApi'
import { serverMessage } from '../identity/serverMessage'
import { ROLE_DISPLAY_NAMES } from '../../config/permissions'
import type { UserRole } from '../../types/auth.types'

const MIN_PASSWORD_LENGTH = 8
const PHONE_RE = /^(\+?91)?[6-9]\d{9}$/
const inputClass =
  'w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:bg-muted disabled:text-muted-foreground'
const buttonClass =
  'rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'

function cleanPhone(value: string): string {
  return value.replace(/[\s-]/g, '')
}

function Field({ id, label, help, children }: { id: string; label: string; help?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">{label}</label>
      {children}
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  )
}

function DetailsForm({ profile, showPhone }: { profile: MyProfile; showPhone: boolean }) {
  const { t } = useTranslation('profile')
  const qc = useQueryClient()
  const [firstName, setFirstName] = useState(profile.first_name)
  const [lastName, setLastName] = useState(profile.last_name)
  const [phone, setPhone] = useState(profile.phone)
  const [problem, setProblem] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => profileApi.update({ first_name: firstName.trim(), last_name: lastName.trim(), phone: showPhone ? cleanPhone(phone) : profile.phone }),
    onSuccess: (saved) => {
      setProblem(null)
      setPhone(saved.phone)
      qc.setQueryData(['my-profile'], saved)
      toast.success(t('details.saved'))
    },
    onError: (err) => setProblem(serverMessage(err) ?? t('errors.saveFailed')),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) {
      setProblem(t('errors.firstNameRequired'))
      return
    }
    if (showPhone && cleanPhone(phone) && !PHONE_RE.test(cleanPhone(phone))) {
      setProblem(t('errors.phoneInvalid'))
      return
    }
    setProblem(null)
    save.mutate()
  }

  const roleName = profile.role ? (ROLE_DISPLAY_NAMES[profile.role as UserRole] ?? profile.role) : ''

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="profile-details-title">
      <h2 id="profile-details-title" className="text-base font-semibold text-foreground">{t('details.title')}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="profile-username" label={t('details.username')}>
          <input id="profile-username" className={inputClass} value={profile.username} disabled readOnly />
        </Field>
        <Field id="profile-role" label={t('details.role')}>
          <input id="profile-role" className={inputClass} value={roleName} disabled readOnly />
        </Field>
        <Field id="profile-email" label={t('details.email')}>
          <input id="profile-email" className={inputClass} value={profile.email} disabled readOnly />
        </Field>
        {showPhone && (
          <Field id="profile-phone" label={t('details.phone')} help={t('details.phoneHelp')}>
            <input
              id="profile-phone" className={inputClass} inputMode="tel" autoComplete="tel" value={phone}
              onChange={(e) => setPhone(e.target.value)} placeholder="9876543210"
            />
          </Field>
        )}
        <Field id="profile-first-name" label={t('details.firstName')}>
          <input id="profile-first-name" className={inputClass} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </Field>
        <Field id="profile-last-name" label={t('details.lastName')}>
          <input id="profile-last-name" className={inputClass} autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </Field>
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <button type="submit" className={buttonClass} disabled={save.isPending}>
        {save.isPending ? t('details.saving') : t('details.save')}
      </button>
    </form>
  )
}

function PasswordForm() {
  const { t } = useTranslation('profile')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const change = useMutation({
    mutationFn: () => profileApi.changePassword(current, next),
    onSuccess: () => {
      setProblem(null)
      setCurrent('')
      setNext('')
      setAgain('')
      toast.success(t('password.saved'))
    },
    onError: (err) => setProblem(serverMessage(err) ?? t('errors.saveFailed')),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!current) {
      setProblem(t('errors.currentRequired'))
    } else if (next.length < MIN_PASSWORD_LENGTH) {
      setProblem(t('errors.newTooShort'))
    } else if (next !== again) {
      setProblem(t('errors.mismatch'))
    } else {
      setProblem(null)
      change.mutate()
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-white p-5" aria-labelledby="profile-password-title">
      <h2 id="profile-password-title" className="text-base font-semibold text-foreground">{t('password.title')}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="profile-current-password" label={t('password.current')}>
          <input id="profile-current-password" type="password" className={inputClass} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <div className="hidden sm:block" />
        <Field id="profile-new-password" label={t('password.new')} help={t('password.hint')}>
          <input id="profile-new-password" type="password" className={inputClass} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field id="profile-repeat-password" label={t('password.confirm')}>
          <input id="profile-repeat-password" type="password" className={inputClass} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        </Field>
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <button type="submit" className={buttonClass} disabled={change.isPending}>
        {change.isPending ? t('password.saving') : t('password.save')}
      </button>
    </form>
  )
}

/** `showPhone` is off for company staff: they have no profile row to keep a number in. */
export function MyProfilePage({ showPhone = true }: { showPhone?: boolean }) {
  const { t } = useTranslation('profile')
  const { data, isError } = useQuery({ queryKey: ['my-profile'], queryFn: () => profileApi.get() })
  // The form keeps its own copy of the values, so mount it only once the profile has loaded.
  const [ready, setReady] = useState(false)
  useEffect(() => { if (data) { setReady(true) } }, [data])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
      </header>
      {isError && <p role="alert" className="text-sm text-destructive">{t('loadError')}</p>}
      {ready && data && <DetailsForm profile={data} showPhone={showPhone} />}
      <PasswordForm />
    </div>
  )
}
