/**
 * AccountStep - Step 2: Credentials and role selection
 */

import {
  Eye,
  EyeOff,
  Check,
  RefreshCw,
  Copy,
  Sparkles,
  ShieldCheck,
  Briefcase,
  Users,
  User,
  Wand2,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_DISPLAY_NAMES, CREATABLE_ROLES } from '../../../../config/permissions'
import type { AccountStepProps } from '../userFormTypes'
import { DEFAULT_PASSWORD } from '../userFormTypes'

const getRoleIcon = (role: string): LucideIcon => {
  switch (role) {
    case 'school_admin': return ShieldCheck
    case 'school_staff': return Briefcase
    case 'parent': return Users
    default: return User
  }
}

export function AccountStep({
  register,
  errors,
  watch,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  passwordCopied,
  onGenerateUsername,
  onGeneratePassword,
  onSetDefaultPassword,
  onCopyPassword,
}: AccountStepProps) {
  const watchedValues = watch()
  const autoGenerate = watchedValues.auto_generate_credentials

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Role Selection */}
      <div>
        <label htmlFor="role" className="block text-sm font-medium text-foreground mb-1.5">
          Role <span className="text-destructive">*</span>
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {CREATABLE_ROLES.map((role) => {
            const RoleIcon = getRoleIcon(role)
            return (
              <label
                key={role}
                className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-primary/50 ${
                  watchedValues.role === role
                    ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                    : 'border-input'
                }`}
              >
                <input
                  type="radio"
                  {...register('role')}
                  value={role}
                  className="sr-only"
                />
                <RoleIcon className="w-8 h-8 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  {ROLE_DISPLAY_NAMES[role]}
                </span>
                {watchedValues.role === role && (
                  <Check className="absolute top-2 right-2 w-4 h-4 text-primary" />
                )}
              </label>
            )
          })}
        </div>
      </div>

      {/* Auto-generate Credentials Toggle */}
      <div className="p-4 bg-gradient-to-r from-primary/5 to-transparent rounded-lg border border-primary/20">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            {...register('auto_generate_credentials')}
            className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50 mt-0.5"
          />
          <div>
            <div className="flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Auto-generate Credentials</span>
              <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">Recommended</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Username will be generated as <code className="bg-muted px-1 rounded">role_identifier</code> (e.g., staff_EMP001, parent_9876543210).
              A secure 8-character password will be created automatically.
            </p>
          </div>
        </label>
      </div>

      {/* Manual Credentials (when auto-generate is off) */}
      {!autoGenerate && (
        <>
          {/* Username */}
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-foreground mb-1.5">
              Username <span className="text-destructive">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                id="username"
                {...register('username')}
                className={`flex-1 px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                  errors.username ? 'border-destructive' : 'border-input'
                }`}
                placeholder="johndoe"
              />
              <button
                type="button"
                onClick={onGenerateUsername}
                className="px-3 py-2 border border-input rounded-lg hover:bg-muted transition-colors flex items-center gap-2 text-sm"
                title="Generate username from name"
              >
                <Sparkles className="w-4 h-4" />
                Auto
              </button>
            </div>
            {errors.username && (
              <p className="mt-1 text-sm text-destructive">{errors.username.message}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-foreground">
                Password <span className="text-destructive">*</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onSetDefaultPassword}
                  className="text-xs text-primary hover:underline"
                >
                  Use Default
                </button>
                <span className="text-muted-foreground">|</span>
                <button
                  type="button"
                  onClick={onGeneratePassword}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generate
                </button>
              </div>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                {...register('password')}
                className={`w-full px-4 py-2.5 pr-24 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                  errors.password ? 'border-destructive' : 'border-input'
                }`}
                placeholder="Min 8 characters"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={onCopyPassword}
                  className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                  title="Copy password"
                >
                  {passwordCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-destructive">{errors.password.message}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Default password: <code className="bg-muted px-1 py-0.5 rounded">{DEFAULT_PASSWORD}</code>
            </p>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-1.5">
              Confirm Password <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                {...register('confirmPassword')}
                className={`w-full px-4 py-2.5 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                  errors.confirmPassword ? 'border-destructive' : 'border-input'
                }`}
                placeholder="Confirm password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-destructive">{errors.confirmPassword.message}</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
