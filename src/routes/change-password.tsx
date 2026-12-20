/**
 * Change Password Page
 * Required for users who must change their password on first login
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Lock, Check, Circle } from 'lucide-react'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '../components/atoms/LanguageSwitcher'
import { authService } from '../services/api/authService'
import { useAuth } from '../contexts/AuthContext'
import { dynamicKey } from '../lib/dynamicKey'

// Rules mirror what the API enforces (SelfPasswordChangeSerializer + Django validators):
// at least 8 characters and not entirely numeric. "Too common" and "too similar to your
// username/name" can only be checked by the server and are reported after submit.
// Messages are i18n keys (auth namespace), translated at render time.
export const passwordRules = {
  minLength: (value: string) => value.length >= 8,
  notNumeric: (value: string) => value.length > 0 && !/^\d+$/.test(value),
}

const changePasswordSchema = z.object({
  new_username: z.string()
    .min(3, 'changePassword.usernameMin')
    .max(30, 'changePassword.usernameMax')
    .regex(/^[a-zA-Z0-9_]+$/, 'changePassword.usernameChars')
    .optional()
    .or(z.literal('')),
  new_password: z.string()
    .min(8, 'changePassword.passwordMin')
    .refine(passwordRules.notNumeric, 'changePassword.passwordNumeric'),
  confirm_password: z.string(),
}).refine((data) => data.new_password === data.confirm_password, {
  message: 'changePassword.passwordMismatch',
  path: ['confirm_password'],
})

/** Pull the first useful message out of a DRF validation error, else a network/generic key. */
export function getChangePasswordError(error: unknown): { text?: string; key?: string } {
  if (axios.isAxiosError(error)) {
    if (!error.response) {return { key: 'errors.network' }}
    if (error.response.status >= 500) {return { key: 'errors.server' }}
    const data = error.response.data as Record<string, unknown> | undefined
    if (data && typeof data === 'object') {
      for (const value of Object.values(data)) {
        const first = Array.isArray(value) ? value[0] : value
        if (typeof first === 'string' && first) {return { text: first }}
      }
    }
  }
  return { key: 'changePassword.failed' }
}

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>

export const Route = createFileRoute('/change-password')({
  component: ChangePasswordPage,
})

function ChangePasswordPage() {
  const { isAuthenticated, isLoading: authLoading, getDashboardPath, refreshUser } = useAuth()
  const navigate = useNavigate()
  const { t } = useTranslation(['auth', 'common'])

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [serverError, setServerError] = useState<{ text?: string; key?: string } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      new_username: '',
      new_password: '',
      confirm_password: '',
    },
  })

  const newPasswordValue = watch('new_password') ?? ''
  const confirmValue = watch('confirm_password') ?? ''
  const ruleStates = [
    { id: 'length', label: 'changePassword.ruleLength', met: passwordRules.minLength(newPasswordValue) },
    { id: 'numeric', label: 'changePassword.ruleNotNumeric', met: passwordRules.notNumeric(newPasswordValue) },
    { id: 'match', label: 'changePassword.ruleMatch', met: newPasswordValue.length > 0 && newPasswordValue === confirmValue },
  ]

  // Redirect if not authenticated or password change not required
  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        navigate({ to: '/auth' })
      } else if (!authService.mustChangePassword()) {
        navigate({ to: getDashboardPath() })
      }
    }
  }, [isAuthenticated, authLoading, navigate, getDashboardPath])

  const handleFormSubmit = async (data: ChangePasswordFormData) => {
    setServerError(null)
    setIsSubmitting(true)

    try {
      await authService.changeMyPassword({
        new_password: data.new_password,
        new_username: data.new_username || undefined,
      })

      // Refresh user data and redirect to dashboard
      await refreshUser()
      navigate({ to: getDashboardPath() })
    } catch (error) {
      console.error('Change password error:', error)
      setServerError(getChangePasswordError(error))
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
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <LanguageSwitcher className="absolute top-3 right-3 bg-white/90" />
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">
              {t('auth:changePassword.title')}
            </h1>
            <p className="text-muted-foreground">
              {t('auth:changePassword.subtitle')}
            </p>
          </div>

          {/* Warning */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-amber-800">
              <strong>{t('auth:changePassword.important')}</strong> {t('auth:changePassword.importantBody')}
            </p>
          </div>

          {/* Server Error */}
          {serverError && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p id="change-password-error" role="alert" className="text-sm text-destructive">
                {serverError.text ?? t(dynamicKey(`auth:${serverError.key ?? 'changePassword.failed'}`))}
              </p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
            {/* New Username (Optional) */}
            <div>
              <label htmlFor="new_username" className="block text-sm font-medium text-foreground mb-2">
                {t('auth:changePassword.newUsernameLabel')}
              </label>
              <input
                type="text"
                id="new_username"
                {...register('new_username')}
                className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                  errors.new_username ? 'border-destructive' : 'border-input'
                }`}
                disabled={isSubmitting}
                placeholder={t('auth:changePassword.newUsernamePlaceholder')}
                autoComplete="username"
                autoCapitalize="none"
                aria-invalid={errors.new_username ? true : undefined}
                aria-describedby={errors.new_username ? 'new_username-error' : undefined}
              />
              {errors.new_username && (
                <p id="new_username-error" role="alert" className="mt-1 text-sm text-destructive">{t(dynamicKey(`auth:${errors.new_username.message ?? ''}`))}</p>
              )}
            </div>

            {/* New Password */}
            <div>
              <label htmlFor="new_password" className="block text-sm font-medium text-foreground mb-2">
                {t('auth:changePassword.newPasswordLabel')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="new_password"
                  {...register('new_password')}
                  className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    errors.new_password ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isSubmitting}
                  placeholder={t('auth:changePassword.newPasswordPlaceholder')}
                  autoComplete="new-password"
                  aria-invalid={errors.new_password ? true : undefined}
                  aria-describedby={errors.new_password ? 'new_password-error password-rules' : 'password-rules'}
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
              {errors.new_password && (
                <p id="new_password-error" role="alert" className="mt-1 text-sm text-destructive">{t(dynamicKey(`auth:${errors.new_password.message ?? ''}`))}</p>
              )}
              <div id="password-rules" className="mt-2 rounded-lg bg-muted/50 p-3">
                <p className="text-sm font-medium text-foreground mb-1">{t('auth:changePassword.rulesTitle')}</p>
                <ul className="space-y-1">
                  {ruleStates.map((rule) => (
                    <li
                      key={rule.id}
                      data-met={rule.met}
                      className={`flex items-center gap-2 text-sm ${rule.met ? 'text-emerald-700' : 'text-muted-foreground'}`}
                    >
                      {rule.met ? <Check className="w-4 h-4" aria-hidden /> : <Circle className="w-4 h-4" aria-hidden />}
                      <span>{t(dynamicKey(`auth:${rule.label}`))}</span>
                      <span className="sr-only">
                        {rule.met ? t('auth:changePassword.ruleMet') : t('auth:changePassword.ruleNotMet')}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">{t('auth:changePassword.rulesHint')}</p>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirm_password" className="block text-sm font-medium text-foreground mb-2">
                {t('auth:changePassword.confirmLabel')}
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirm_password"
                  {...register('confirm_password')}
                  className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    errors.confirm_password ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isSubmitting}
                  placeholder={t('auth:changePassword.confirmPlaceholder')}
                  autoComplete="new-password"
                  aria-invalid={errors.confirm_password ? true : undefined}
                  aria-describedby={errors.confirm_password ? 'confirm_password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirmPassword ? t('auth:login.hidePassword') : t('auth:login.showPassword')}
                  aria-pressed={showConfirmPassword}
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {errors.confirm_password && (
                <p id="confirm_password-error" role="alert" className="mt-1 text-sm text-destructive">{t(dynamicKey(`auth:${errors.confirm_password.message ?? ''}`))}</p>
              )}
            </div>

            {/* Submit Button */}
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
                  {t('auth:changePassword.submitting')}
                </span>
              ) : (
                t('auth:changePassword.submit')
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
