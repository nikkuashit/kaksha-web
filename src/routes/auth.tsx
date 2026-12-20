import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { GraduationCap, BookOpen, Users, Award, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { authService } from '../services/api/authService'
import axios from 'axios'
import { useBranding } from '../lib/branding'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../components/atoms/LanguageSwitcher'
import { clearSignOutNotice, peekSignOutNotice } from '../lib/idleSession'
import { SchoolLogo } from '../components/branding/SchoolLogo'
import { CoverImage } from '../components/branding/CoverImage'
import { dynamicKey } from '../lib/dynamicKey'

// Zod Schema for Sign In. Messages are i18n keys (auth namespace), translated at render time.
const signInSchema = z.object({
  identifier: z.string().min(1, 'login.identifierRequired'),
  password: z.string().min(1, 'login.passwordRequired'),
})

type SignInFormData = z.infer<typeof signInSchema>

/** Turn a failed login request into a human, translated message. */
export function getSignInErrorKey(error: unknown): string {
  if (!axios.isAxiosError(error) || !error.response) {
    // No response at all: offline, DNS failure, server down, CORS...
    return 'errors.network'
  }
  const status = error.response.status
  if (status === 429) {return 'errors.tooMany'}
  if (status >= 500) {return 'errors.server'}
  return 'errors.invalidCredentials'
}

// Define search params type
interface AuthSearchParams {
  redirect?: string
}

export const Route = createFileRoute('/auth')({
  component: AuthPage,
  validateSearch: (search: Record<string, unknown>): AuthSearchParams => {
    return {
      redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
    }
  },
})

function AuthPage() {
  const { login, isAuthenticated, isLoading: authLoading, getDashboardPath } = useAuth()
  const navigate = useNavigate()
  const search = useSearch({ from: '/auth' })
  const branding = useBranding()
  const { t } = useTranslation(['auth', 'common'])
  const schoolName = branding.schoolName

  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null) // i18n key under the auth namespace
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signOutNotice] = useState<string | null>(() => peekSignOutNotice())
  useEffect(() => {
    clearSignOutNotice()
  }, [])

  // Sign In Form
  const signInForm = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  })

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      if (authService.mustChangePassword()) {
        navigate({ to: '/change-password' })
        return
      }
      const redirectTo = search.redirect || getDashboardPath()
      navigate({ to: redirectTo })
    }
  }, [isAuthenticated, authLoading, navigate, search.redirect, getDashboardPath])

  const handleSignIn = async (data: SignInFormData) => {
    setServerError(null)
    setIsSubmitting(true)

    try {
      await login({ email: data.identifier, password: data.password })

      // Check if user must change password on first login
      if (authService.mustChangePassword()) {
        navigate({ to: '/change-password' })
        return
      }

      const redirectTo = search.redirect || getDashboardPath()
      navigate({ to: redirectTo })
    } catch (error) {
      console.error('Sign in error:', error)
      setServerError(getSignInErrorKey(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Show loading while checking auth state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-primary mx-auto mb-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-muted-foreground">{t('common:loading')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex relative">
      <LanguageSwitcher className="absolute top-3 right-3 z-20 bg-background/90 backdrop-blur" />
      {/* Left Side - 60% - Background with Description */}
      <div className="hidden lg:flex lg:w-[60%] bg-gradient-to-br from-primary via-primary/90 to-primary/80 relative overflow-hidden">
        {/* Optional school cover picture; the tint above it keeps the white text readable. */}
        {branding.coverUrl && (
          <>
            <CoverImage url={branding.coverUrl} eager />
            <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/80 to-primary/70" aria-hidden />
            <div className="absolute inset-0 bg-black/30" aria-hidden />
          </>
        )}
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-16 py-12">
          <div className="max-w-xl">
            {/* Logo/Brand */}
            <div className="mb-8">
              <div className="mb-6">
                <SchoolLogo
                  url={branding.logoUrl}
                  name={schoolName}
                  size={72}
                  fallbackClassName="bg-white/20 text-white rounded-xl backdrop-blur-sm"
                  eager
                />
              </div>
              <h1 className="text-5xl font-bold text-white mb-4">
                {schoolName}
              </h1>
              <p className="text-white/90 text-xl">
                {branding.organization?.location || `Powered by ${branding.product_name}`}
              </p>
            </div>

            {/* Description */}
            <div className="mb-12">
              <p className="text-white/95 text-lg leading-relaxed mb-6">
                Join our community of learners and educators dedicated to fostering holistic development
                and academic excellence. Access personalized learning resources, track progress, and stay
                connected with our vibrant school community.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">CBSE Affiliated</h3>
                  <p className="text-white/80">
                    Comprehensive curriculum aligned with national standards
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Modern Learning</h3>
                  <p className="text-white/80">
                    Smart classrooms and digital resources for enhanced learning
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Experienced Faculty</h3>
                  <p className="text-white/80">
                    Dedicated teachers committed to student success
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Holistic Development</h3>
                  <p className="text-white/80">
                    Focus on academics, sports, arts, and character building
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - 40% - Authentication Forms */}
      <div className="w-full lg:w-[40%] flex items-center justify-center p-6 pt-16 sm:p-8 bg-background">
        <div className="w-full max-w-md">
          {/* School brand on small screens (the hero panel is desktop only) */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <SchoolLogo url={branding.logoUrl} name={schoolName} size={48} decorative eager />
            <div className="min-w-0">
              <p className="text-lg font-bold text-foreground leading-tight truncate">{schoolName}</p>
              <p className="text-xs text-muted-foreground">{`Powered by ${branding.product_name}`}</p>
            </div>
          </div>
          {/* Back to Home Link */}
          <div className="mb-8">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              {t('auth:login.backToHome')}
            </a>
          </div>

          {/* Form Title */}
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-foreground mb-2">
              {t('auth:login.welcomeBack')}
            </h2>
            <p className="text-muted-foreground">
              {t('auth:login.subtitle')}
            </p>
          </div>

          {signOutNotice && (
            <div className="mb-6 p-4 bg-muted border border-border rounded-lg">
              <p role="status" className="text-sm text-foreground">{signOutNotice}</p>
            </div>
          )}

          {/* Server Error Message */}
          {serverError && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p id="signin-error" role="alert" className="text-sm text-destructive">{t(dynamicKey(`auth:${serverError}`))}</p>
            </div>
          )}

          {/* Sign In Form */}
          <form onSubmit={signInForm.handleSubmit(handleSignIn)} className="space-y-4">
              <div>
                <label htmlFor="identifier" className="block text-sm font-medium text-foreground mb-2">
                  {t('auth:login.identifierLabel')}
                </label>
                <input
                  type="text"
                  id="identifier"
                  {...signInForm.register('identifier')}
                  className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    signInForm.formState.errors.identifier ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isSubmitting}
                  placeholder={t('auth:login.identifierPlaceholder')}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  aria-invalid={signInForm.formState.errors.identifier ? true : undefined}
                  aria-describedby={signInForm.formState.errors.identifier ? 'identifier-error' : serverError ? 'signin-error' : undefined}
                />
                {signInForm.formState.errors.identifier && (
                  <p id="identifier-error" role="alert" className="mt-1 text-sm text-destructive">{t(dynamicKey(`auth:${signInForm.formState.errors.identifier.message ?? ''}`))}</p>
                )}
              </div>

              <div>
                <label htmlFor="signin-password" className="block text-sm font-medium text-foreground mb-2">
                  {t('auth:login.passwordLabel')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="signin-password"
                    {...signInForm.register('password')}
                    className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      signInForm.formState.errors.password ? 'border-destructive' : 'border-input'
                    }`}
                    disabled={isSubmitting}
                    placeholder={t('auth:login.passwordPlaceholder')}
                    autoComplete="current-password"
                    aria-invalid={signInForm.formState.errors.password ? true : undefined}
                    aria-describedby={signInForm.formState.errors.password ? 'signin-password-error' : serverError ? 'signin-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? t('auth:login.hidePassword') : t('auth:login.showPassword')}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {signInForm.formState.errors.password && (
                  <p id="signin-password-error" role="alert" className="mt-1 text-sm text-destructive">{t(dynamicKey(`auth:${signInForm.formState.errors.password.message ?? ''}`))}</p>
                )}
              </div>

              <p className="text-sm text-muted-foreground">{t('auth:login.forgotHelp')}</p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {t('auth:login.signingIn')}
                  </span>
                ) : (
                  t('auth:login.signIn')
                )}
              </button>
          </form>

          {/* Info Text */}
          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground text-center">
              {t('auth:login.noAccount')}
            </p>
            <p className="text-sm text-muted-foreground text-center mt-2">
              {t('auth:login.newSchool')}{' '}
              <a href="/signup" className="text-primary hover:underline font-medium">
                {t('auth:login.signUpHere')}
              </a>
            </p>
          </div>

          {/* Mobile Description */}
          <div className="lg:hidden mt-8 pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground text-center">
              {t('auth:login.terms')}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
