/**
 * Public Organization Signup Wizard
 * Flow: Demo -> Sign up (account) -> Details (school) -> Price Plan -> Ready to go
 *
 * Unauthenticated route - this and /auth are the only public pages in the
 * app since the marketing site was removed; this is pure self-serve
 * tenant onboarding, not a revival of that site.
 */
import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import {
  Building2, User, MapPin, CreditCard, CheckCircle2,
  ArrowRight, ArrowLeft, Loader2, PlayCircle, Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { signupService, type SignupPayload } from '../services/api/signupApi'
import { storeAuthResponse } from '../services/api/authService'
import { startDemoSession } from '../lib/demo'
import { SignupPricing } from '../components/pricing/SignupPricing'
import { ContactVerifier } from '../components/auth/ContactVerifier'
import { AttendanceModeChoice } from '../components/attendance/AttendanceModeChoice'
import { ATTENDANCE_MODE_LABEL } from '../components/attendance/attendanceModeOptions'
import type { AttendanceMode } from '../services/api/attendanceModesApi'

export const Route = createFileRoute('/signup')({
  component: SignupWizard,
})

type Step = 'demo' | 'account' | 'details' | 'plan' | 'ready'

const STEPS: { id: Step; label: string }[] = [
  { id: 'demo', label: 'Demo' },
  { id: 'account', label: 'Sign Up' },
  { id: 'details', label: 'Details' },
  { id: 'plan', label: 'Price Plan' },
  { id: 'ready', label: 'Ready to Go' },
]

interface WizardState {
  first_name: string
  last_name: string
  email: string
  phone: string
  username: string
  password: string
  organization_name: string
  slug: string
  school_name: string
  address_line1: string
  city: string
  state: string
  postal_code: string
  estimated_students: number
  attendance_mode: AttendanceMode
  notification_tier: string
}

const initialState: WizardState = {
  first_name: '', last_name: '', email: '', phone: '', username: '', password: '',
  organization_name: '', slug: '', school_name: '',
  address_line1: '', city: '', state: '', postal_code: '',
  estimated_students: 100,
  attendance_mode: 'daily',
  notification_tier: 'none',
}

function isIndianMobile(value: string) {
  return /^(\+?91)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, ''))
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

function SignupWizard() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('demo')
  const [form, setForm] = useState<WizardState>(initialState)
  const [submitting, setSubmitting] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Sign-up verification: shown only when the API says codes are required (it is switched on in the server settings).
  const [verify, setVerify] = useState(false)
  const [emailToken, setEmailToken] = useState<string | null>(null)
  const [phoneToken, setPhoneToken] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(() => signupService.getConfig())
      .then((cfg) => { if (alive) { setVerify(Boolean(cfg?.verification_required)) } })
      .catch(() => undefined)
    return () => { alive = false }
  }, [])

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  const update = (field: keyof WizardState, value: string | number) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value }
      // Auto-slug from organization name, but only until the user edits
      // the slug field themselves
      if (field === 'organization_name' && !prev.slug) {
        next.slug = slugify(String(value))
      }
      return next
    })
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleTryDemo = async () => {
    setDemoLoading(true)
    try {
      const { path } = await startDemoSession('principal')
      toast.success('Welcome to the demo! Look around - nothing you change here is saved.')
      navigate({ to: path })
    } catch (error) {
      toast.error('Failed to start demo. Please try again.')
      console.error(error)
    } finally {
      setDemoLoading(false)
    }
  }

  const validateAccountStep = () => {
    const next: Record<string, string> = {}
    if (!form.first_name) next.first_name = 'Required'
    if (!form.last_name) next.last_name = 'Required'
    if (!form.email) next.email = 'Required'
    if (verify) {
      if (!isIndianMobile(form.phone)) {
        next.phone = 'Enter a 10-digit mobile number'
      } else if (!phoneToken) {
        next.phone = 'Please verify your mobile number'
      }
      if (!emailToken && form.email) {
        next.email = 'Please verify your email address'
      }
    }
    if (!form.username) next.username = 'Required'
    if (!form.password || form.password.length < 8) next.password = 'At least 8 characters'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const validateDetailsStep = () => {
    const next: Record<string, string> = {}
    if (!form.organization_name) next.organization_name = 'Required'
    if (!form.slug) next.slug = 'Required'
    if (!form.school_name) next.school_name = 'Required'
    if (!form.address_line1) next.address_line1 = 'Required'
    if (!form.city) next.city = 'Required'
    if (!form.state) next.state = 'Required'
    if (!form.postal_code) next.postal_code = 'Required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const goNext = () => {
    if (step === 'account' && !validateAccountStep()) return
    if (step === 'details' && !validateDetailsStep()) return
    const nextIndex = Math.min(stepIndex + 1, STEPS.length - 1)
    setStep(STEPS[nextIndex].id)
  }

  const goBack = () => {
    const prevIndex = Math.max(stepIndex - 1, 0)
    setStep(STEPS[prevIndex].id)
  }

  const handleComplete = async () => {
    setSubmitting(true)
    try {
      const payload: SignupPayload = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        username: form.username,
        password: form.password,
        organization_name: form.organization_name,
        slug: form.slug,
        school_name: form.school_name,
        address_line1: form.address_line1,
        city: form.city,
        state: form.state,
        postal_code: form.postal_code,
        attendance_mode: form.attendance_mode,
        ...(verify && emailToken && phoneToken
          ? { phone: form.phone.replace(/[\s-]/g, ''), email_verification: emailToken, phone_verification: phoneToken }
          : {}),
        ...(form.notification_tier !== 'none' ? { notification_tier: form.notification_tier } : {}),
      }
      const data = await signupService.signup(payload)
      storeAuthResponse(data)
      localStorage.removeItem('demo_mode')
      toast.success(`Welcome to ${data.organization.name}! You're all set.`)
      navigate({ to: '/admin' })
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: Record<string, string[] | string> } }
      const data = axiosError.response?.data
      if (data) {
        const fieldErrors: Record<string, string> = {}
        for (const [key, value] of Object.entries(data)) {
          fieldErrors[key] = Array.isArray(value) ? value[0] : String(value)
        }
        setErrors(fieldErrors)
        const firstError = Object.values(fieldErrors)[0]
        toast.error(firstError || 'Signup failed. Please check your details.')
      } else {
        toast.error('Signup failed. Please try again.')
      }
      console.error(error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-primary font-bold text-2xl mb-2">
            <Building2 className="w-7 h-7" />
            Kaksha
          </div>
          <p className="text-muted-foreground">Set up your school in a few minutes</p>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-between mb-8">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    i < stepIndex
                      ? 'bg-primary text-primary-foreground'
                      : i === stepIndex
                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                        : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {i < stepIndex ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                </div>
                <span className="text-xs text-muted-foreground hidden sm:block">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 mx-2 ${i < stepIndex ? 'bg-primary' : 'bg-muted'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl border border-border shadow-sm p-8">
          {step === 'demo' && (
            <div className="text-center space-y-6">
              <Sparkles className="w-12 h-12 text-primary mx-auto" />
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">See it in action first</h2>
                <p className="text-muted-foreground">
                  Click around a live sandbox with sample students, grades, and sections -
                  no signup required, and nothing you do here affects your real data later.
                </p>
              </div>
              <button
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 mx-auto"
              >
                {demoLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
                Try Interactive Demo
              </button>
              <div>
                <button
                  onClick={() => setStep('account')}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors underline"
                >
                  Skip the demo, I'll sign up directly
                </button>
              </div>
            </div>
          )}

          {step === 'account' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">Create your admin account</h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="First name" error={errors.first_name}>
                  <input value={form.first_name} onChange={(e) => update('first_name', e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg" />
                </Field>
                <Field label="Last name" error={errors.last_name}>
                  <input value={form.last_name} onChange={(e) => update('last_name', e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg" />
                </Field>
              </div>
              <Field label="Email" error={errors.email}>
                <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              {verify && (
                <>
                  <ContactVerifier channel="email" target={form.email.trim()} ready={/^\S+@\S+\.\S+$/.test(form.email.trim())}
                    onToken={setEmailToken} />
                  <Field label="Mobile number" error={errors.phone} hint="Used for important alerts about your school">
                    <input type="tel" inputMode="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-lg" placeholder="9876543210" />
                  </Field>
                  <ContactVerifier channel="phone" target={form.phone.replace(/[\s-]/g, '')} ready={isIndianMobile(form.phone)}
                    onToken={setPhoneToken} />
                </>
              )}
              <Field label="Username" error={errors.username}>
                <input value={form.username} onChange={(e) => update('username', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              <Field label="Password" error={errors.password}>
                <input type="password" value={form.password} onChange={(e) => update('password', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
            </div>
          )}

          {step === 'details' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">Your school's details</h2>
              </div>
              <Field label="Organization name" error={errors.organization_name}>
                <input value={form.organization_name} onChange={(e) => update('organization_name', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              <Field
                label="Subdomain"
                error={errors.slug}
                hint={form.slug ? `Your school will be reachable at ${form.slug}.yourapp.com` : undefined}
              >
                <input value={form.slug} onChange={(e) => update('slug', slugify(e.target.value))}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              <Field label="School name" error={errors.school_name}>
                <input value={form.school_name} onChange={(e) => update('school_name', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              <Field label="Address" error={errors.address_line1}>
                <input value={form.address_line1} onChange={(e) => update('address_line1', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg" />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="City" error={errors.city}>
                  <input value={form.city} onChange={(e) => update('city', e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg" />
                </Field>
                <Field label="State" error={errors.state}>
                  <input value={form.state} onChange={(e) => update('state', e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg" />
                </Field>
                <Field label="Postal code" error={errors.postal_code}>
                  <input value={form.postal_code} onChange={(e) => update('postal_code', e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg" />
                </Field>
              </div>
              <div className="pt-4 border-t border-border space-y-2">
                <AttendanceModeChoice
                  value={form.attendance_mode}
                  onChange={(mode) => setForm((prev) => ({ ...prev, attendance_mode: mode }))}
                />
                <p className="text-xs text-muted-foreground">You can change this later in Settings.</p>
              </div>
            </div>
          )}

          {step === 'plan' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">Estimate your pricing</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Every module is included on your trial - no feature is locked. Move the slider to see
                what it would cost at different school sizes.
              </p>
              <SignupPricing
                students={form.estimated_students}
                onStudentsChange={(n) => update('estimated_students', n)}
                tier={form.notification_tier}
                onTierChange={(key) => setForm((prev) => ({ ...prev, notification_tier: key }))}
              />
            </div>
          )}

          {step === 'ready' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">Ready to go</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Review your details, then complete setup - you'll be logged straight into
                your new admin dashboard.
              </p>
              <div className="bg-muted/30 rounded-lg p-4 space-y-2 text-sm">
                <SummaryRow label="Admin" value={`${form.first_name} ${form.last_name} (${form.username})`} />
                <SummaryRow label="Organization" value={form.organization_name} />
                <SummaryRow label="Subdomain" value={`${form.slug}.yourapp.com`} />
                <SummaryRow label="School" value={form.school_name} />
                <SummaryRow label="Location" value={`${form.city}, ${form.state} ${form.postal_code}`} />
                <SummaryRow label="Attendance" value={ATTENDANCE_MODE_LABEL[form.attendance_mode]} />
                <SummaryRow label="Plan" value="Standard (30-day trial, all modules included)" />
              </div>
              <button
                onClick={handleComplete}
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                Complete Setup &amp; Log In
              </button>
            </div>
          )}

          {/* Nav buttons */}
          {step !== 'demo' && step !== 'ready' && (
            <div className="flex justify-between mt-6 pt-6 border-t border-border">
              <button
                onClick={goBack}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={goNext}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
          {step === 'ready' && (
            <div className="flex justify-start mt-2">
              <button
                onClick={goBack}
                disabled={submitting}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{' '}
          <Link to="/auth" className="text-primary hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div>
      {/* The input sits INSIDE the label, so the label names it for screen readers and tests. */}
      <label className="block">
        <span className="block text-sm font-medium text-muted-foreground mb-1">{label}</span>
        {children}
      </label>
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      {!error && hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  )
}
