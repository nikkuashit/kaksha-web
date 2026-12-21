/**
 * EditUserModal Component
 * Modal form for editing existing users
 */

import { intlLocale } from '@/lib/locale'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2 } from 'lucide-react'
import type { UserProfile } from '../../../types/auth.types'
import { ROLE_DISPLAY_NAMES, CREATABLE_ROLES } from '../../../config/permissions'

// Edit user schema (password not required for edits)
const editUserSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.enum(['school_admin', 'school_staff', 'counsellor', 'clerk', 'accountant', 'nurse', 'parent', 'student'] as const),
  phone: z.string().optional(),
  is_active: z.boolean(),
  // Staff-specific fields
  department: z.string().optional(),
  designation: z.string().optional(),
  // Student-specific fields
  admission_no: z.string().optional(),
  roll_no: z.string().optional(),
})

type EditUserFormData = z.infer<typeof editUserSchema>

interface EditUserModalProps {
  isOpen: boolean
  user: UserProfile | null
  onClose: () => void
  onSubmit: (userId: number, data: EditUserFormData) => Promise<void>
}

export function EditUserModal({ isOpen, user, onClose, onSubmit }: EditUserModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
  })

  const selectedRole = watch('role')

  // Reset form when user changes
  useEffect(() => {
    if (user && isOpen) {
      reset({
        email: user.email,
        username: user.username,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        role: (user.role || (user.is_superuser ? 'school_admin' : user.is_staff ? 'school_admin' : 'student')) as 'school_admin' | 'school_staff' | 'counsellor' | 'clerk' | 'accountant' | 'nurse' | 'parent' | 'student',
        phone: user.phone || '',
        is_active: user.is_active,
      })
    }
  }, [user, isOpen, reset])

  const handleFormSubmit = async (data: EditUserFormData) => {
    if (!user) {return}

    setServerError(null)
    setIsSubmitting(true)
    try {
      await onSubmit(user.pk, data)
      onClose()
    } catch (error: unknown) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Failed to update user. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setServerError(null)
    onClose()
  }

  if (!isOpen || !user) {return null}

  const isSuperAdmin = user.is_superuser

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Edit User</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {user.first_name} {user.last_name} (@{user.username})
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90dvh-140px)]">
          {serverError && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          {isSuperAdmin && (
            <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                This is a Super Admin account. Some fields cannot be modified.
              </p>
            </div>
          )}

          <form id="edit-user-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit_first_name" className="block text-sm font-medium text-foreground mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="edit_first_name"
                    {...register('first_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.first_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="John"
                  />
                  {errors.first_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.first_name.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit_last_name" className="block text-sm font-medium text-foreground mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="edit_last_name"
                    {...register('last_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.last_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Doe"
                  />
                  {errors.last_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.last_name.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit_email" className="block text-sm font-medium text-foreground mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="edit_email"
                    {...register('email')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.email ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="john.doe@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit_username" className="block text-sm font-medium text-foreground mb-1.5">
                    Username *
                  </label>
                  <input
                    type="text"
                    id="edit_username"
                    {...register('username')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.username ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="johndoe"
                  />
                  {errors.username && (
                    <p className="mt-1 text-sm text-destructive">{errors.username.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="edit_phone" className="block text-sm font-medium text-foreground mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="edit_phone"
                    {...register('phone')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    placeholder="+91 9876543210"
                  />
                </div>

                <div>
                  <label htmlFor="edit_role" className="block text-sm font-medium text-foreground mb-1.5">
                    Role *
                  </label>
                  <select
                    id="edit_role"
                    {...register('role')}
                    disabled={isSuperAdmin}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                      errors.role ? 'border-destructive' : 'border-input'
                    }`}
                  >
                    {CREATABLE_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_DISPLAY_NAMES[role]}
                      </option>
                    ))}
                  </select>
                  {errors.role && (
                    <p className="mt-1 text-sm text-destructive">{errors.role.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Role-specific fields */}
            {selectedRole === 'school_staff' && (
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Staff Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit_department" className="block text-sm font-medium text-foreground mb-1.5">
                      Department
                    </label>
                    <input
                      type="text"
                      id="edit_department"
                      {...register('department')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="e.g., Mathematics"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit_designation" className="block text-sm font-medium text-foreground mb-1.5">
                      Designation
                    </label>
                    <input
                      type="text"
                      id="edit_designation"
                      {...register('designation')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="e.g., Senior Teacher"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedRole === 'student' && (
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Student Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="edit_admission_no" className="block text-sm font-medium text-foreground mb-1.5">
                      Admission Number
                    </label>
                    <input
                      type="text"
                      id="edit_admission_no"
                      {...register('admission_no')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="e.g., ADM2024001"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit_roll_no" className="block text-sm font-medium text-foreground mb-1.5">
                      Roll Number
                    </label>
                    <input
                      type="text"
                      id="edit_roll_no"
                      {...register('roll_no')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="e.g., 15"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Status */}
            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_active')}
                  disabled={isSuperAdmin}
                  className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                />
                <div>
                  <span className="text-sm font-medium text-foreground">Active Account</span>
                  <p className="text-xs text-muted-foreground">User can log in and access the system</p>
                </div>
              </label>
            </div>

            {/* Account Info */}
            <div className="p-4 bg-muted/50 rounded-lg">
              <h3 className="text-sm font-semibold text-foreground mb-2">Account Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Joined:</span>
                  <span className="ml-2 text-foreground">
                    {user.date_joined ? new Date(user.date_joined).toLocaleDateString(intlLocale()) : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Last Login:</span>
                  <span className="ml-2 text-foreground">
                    {user.last_login ? new Date(user.last_login).toLocaleDateString(intlLocale()) : 'Never'}
                  </span>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-user-form"
            disabled={isSubmitting}
            className="px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

export type { EditUserFormData }
