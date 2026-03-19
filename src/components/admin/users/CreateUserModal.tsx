/**
 * CreateUserModal Component
 * Enhanced stepper-based modal for creating new users with:
 * - Multi-step wizard flow
 * - Auto-generated credentials (username from role_identifier, secure password)
 * - Department/Designation dropdowns from API
 * - Credentials display after creation
 */

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  X,
  Eye,
  EyeOff,
  Loader2,
  User,
  Lock,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
  Copy,
  Check,
  Mail,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  GraduationCap,
  Users,
  Wand2,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_DISPLAY_NAMES, CREATABLE_ROLES } from '../../../config/permissions'
import { departmentApi, designationApi } from '../../../services/api/hrApi'
import type { Department, Designation } from '../../../types/hr.types'
import type { CreateUserResponse } from '../../../types/auth.types'
import { toast } from 'sonner'
import { CredentialsModal, type UserCredentials } from './CredentialsModal'

// Schema with conditional validation based on auto_generate_credentials
const createUserSchema = z.object({
  email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  username: z.string().optional(),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.enum(['school_admin', 'school_staff', 'parent', 'student'] as const),
  phone: z.string().optional(),
  is_active: z.boolean(),
  // Auto-generation option
  auto_generate_credentials: z.boolean(),
  // Staff-specific fields
  department: z.string().optional(),
  designation: z.string().optional(),
  employee_id: z.string().optional(),
  // Student-specific fields
  admission_no: z.string().optional(),
  roll_no: z.string().optional(),
  // Options
  send_welcome_email: z.boolean(),
}).refine((data) => {
  // If not auto-generating, username is required
  if (!data.auto_generate_credentials) {
    return data.username && data.username.length >= 3
  }
  return true
}, {
  message: 'Username is required (min 3 characters)',
  path: ['username'],
}).refine((data) => {
  // If not auto-generating, password is required
  if (!data.auto_generate_credentials) {
    return data.password && data.password.length >= 8
  }
  return true
}, {
  message: 'Password is required (min 8 characters)',
  path: ['password'],
}).refine((data) => {
  // Passwords must match if provided
  if (!data.auto_generate_credentials && data.password) {
    return data.password === data.confirmPassword
  }
  return true
}, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
}).refine((data) => {
  // If auto-generating for staff, employee_id is required
  if (data.auto_generate_credentials && (data.role === 'school_staff' || data.role === 'school_admin')) {
    return data.employee_id && data.employee_id.trim().length > 0
  }
  return true
}, {
  message: 'Employee ID is required for auto-generated credentials',
  path: ['employee_id'],
}).refine((data) => {
  // If auto-generating for parent, phone is required
  if (data.auto_generate_credentials && data.role === 'parent') {
    return data.phone && data.phone.trim().length > 0
  }
  return true
}, {
  message: 'Phone number is required for auto-generated credentials',
  path: ['phone'],
}).refine((data) => {
  // If auto-generating for student, admission_no is required
  if (data.auto_generate_credentials && data.role === 'student') {
    return data.admission_no && data.admission_no.trim().length > 0
  }
  return true
}, {
  message: 'Admission number is required for auto-generated credentials',
  path: ['admission_no'],
})

type CreateUserFormData = z.infer<typeof createUserSchema>

interface CreateUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateUserFormData) => Promise<CreateUserResponse>
}

const DEFAULT_PASSWORD = 'Welcome@123'

const STEPS = [
  { id: 1, title: 'Basic Info', icon: User, description: 'Name and contact details' },
  { id: 2, title: 'Account', icon: Lock, description: 'Credentials and role' },
  { id: 3, title: 'Role Details', icon: Briefcase, description: 'Role-specific information' },
  { id: 4, title: 'Review', icon: CheckCircle2, description: 'Confirm and create' },
]

export function CreateUserModal({ isOpen, onClose, onSubmit }: CreateUserModalProps) {
  // Step state
  const [currentStep, setCurrentStep] = useState(1)

  // UI states
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [passwordCopied, setPasswordCopied] = useState(false)

  // Data states
  const [departments, setDepartments] = useState<Department[]>([])
  const [designations, setDesignations] = useState<Designation[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)

  // Credentials modal state
  const [showCredentials, setShowCredentials] = useState(false)
  const [createdCredentials, setCreatedCredentials] = useState<UserCredentials | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      is_active: true,
      role: 'school_staff',
      auto_generate_credentials: true, // Default to auto-generate
      password: DEFAULT_PASSWORD,
      confirmPassword: DEFAULT_PASSWORD,
      send_welcome_email: true,
    },
  })

  const watchedValues = watch()
  const selectedRole = watchedValues.role
  const firstName = watchedValues.first_name
  const lastName = watchedValues.last_name
  const autoGenerate = watchedValues.auto_generate_credentials

  // Fetch departments and designations
  const fetchReferenceData = useCallback(async () => {
    setIsLoadingData(true)
    try {
      const [deptData, desgData] = await Promise.all([
        departmentApi.getAll({ is_active: true }),
        designationApi.getAll(),
      ])
      setDepartments(deptData)
      setDesignations(desgData.filter(d => d.is_active))
    } catch (error) {
      console.error('Failed to fetch reference data:', error)
    } finally {
      setIsLoadingData(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      fetchReferenceData()
    }
  }, [isOpen, fetchReferenceData])

  // Auto-generate username from first and last name
  const generateUsername = useCallback(() => {
    if (firstName && lastName) {
      const base = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`
        .replace(/[^a-z0-9.]/g, '')
        .replace(/\.+/g, '.')
      // Add random suffix to ensure uniqueness
      const suffix = Math.floor(Math.random() * 100)
      setValue('username', `${base}${suffix}`, { shouldValidate: true })
    }
  }, [firstName, lastName, setValue])

  // Auto-generate username when name changes
  useEffect(() => {
    if (firstName && lastName && !watchedValues.username) {
      generateUsername()
    }
  }, [firstName, lastName, generateUsername, watchedValues.username])

  // Generate random password
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
    const specials = '@#$%!'
    let password = ''

    // Ensure at least one uppercase, lowercase, number, and special
    password += chars.charAt(Math.floor(Math.random() * 26)) // uppercase
    password += chars.charAt(26 + Math.floor(Math.random() * 26)) // lowercase
    password += chars.charAt(52 + Math.floor(Math.random() * 8)) // number
    password += specials.charAt(Math.floor(Math.random() * specials.length)) // special

    // Fill remaining with random chars
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }

    // Shuffle the password
    password = password.split('').sort(() => Math.random() - 0.5).join('')

    setValue('password', password, { shouldValidate: true })
    setValue('confirmPassword', password, { shouldValidate: true })
    setShowPassword(true)
    toast.success('Password generated!')
  }

  // Set default password
  const setDefaultPassword = () => {
    setValue('password', DEFAULT_PASSWORD, { shouldValidate: true })
    setValue('confirmPassword', DEFAULT_PASSWORD, { shouldValidate: true })
    toast.success('Default password set')
  }

  // Copy password to clipboard
  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(watchedValues.password || '')
      setPasswordCopied(true)
      toast.success('Password copied to clipboard')
      setTimeout(() => setPasswordCopied(false), 2000)
    } catch {
      toast.error('Failed to copy password')
    }
  }

  // Validate current step before proceeding
  const validateStep = async (step: number): Promise<boolean> => {
    switch (step) {
      case 1:
        return await trigger(['first_name', 'last_name', 'email', 'phone'])
      case 2:
        return await trigger(['username', 'password', 'confirmPassword', 'role'])
      case 3:
        // Role-specific validation
        if (selectedRole === 'school_staff') {
          return await trigger(['department', 'designation'])
        }
        if (selectedRole === 'student') {
          return await trigger(['admission_no', 'roll_no'])
        }
        return true
      default:
        return true
    }
  }

  const nextStep = async () => {
    const isValid = await validateStep(currentStep)
    if (isValid && currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleFormSubmit = async (data: CreateUserFormData) => {
    setServerError(null)
    setIsSubmitting(true)
    try {
      const response = await onSubmit(data)

      // If auto-generated credentials, show them in modal
      if (data.auto_generate_credentials && response.generated_username && response.generated_password) {
        setCreatedCredentials({
          username: response.generated_username,
          password: response.generated_password,
          name: `${data.first_name} ${data.last_name}`,
          email: data.email || response.email,
          phone: data.phone,
          role: data.role,
        })
        setShowCredentials(true)
      }

      reset()
      setCurrentStep(1)
      onClose()
    } catch (error: unknown) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Failed to create user. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    reset()
    setCurrentStep(1)
    setServerError(null)
    onClose()
  }

  if (!isOpen) {return null}

  const getRoleIcon = (role: string): LucideIcon => {
    switch (role) {
      case 'school_admin': return ShieldCheck
      case 'school_staff': return Briefcase
      case 'parent': return Users
      case 'student': return GraduationCap
      default: return User
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Create New User</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].description}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              const isActive = currentStep === step.id
              const isCompleted = currentStep > step.id

              return (
                <div key={step.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isActive
                          ? 'bg-primary text-white ring-4 ring-primary/20'
                          : isCompleted
                          ? 'bg-green-500 text-white'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <span
                      className={`text-xs mt-1.5 font-medium ${
                        isActive ? 'text-primary' : isCompleted ? 'text-green-600' : 'text-muted-foreground'
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`w-16 h-0.5 mx-2 mt-[-18px] ${
                        currentStep > step.id ? 'bg-green-500' : 'bg-muted'
                      }`}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-6 overflow-y-auto max-h-[calc(90vh-280px)]">
          {serverError && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <form id="create-user-form" onSubmit={handleSubmit(handleFormSubmit)}>
            {/* Step 1: Basic Information */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="first_name" className="block text-sm font-medium text-foreground mb-1.5">
                      First Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      id="first_name"
                      {...register('first_name')}
                      className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                        errors.first_name ? 'border-destructive' : 'border-input'
                      }`}
                      placeholder="John"
                      autoFocus
                    />
                    {errors.first_name && (
                      <p className="mt-1 text-sm text-destructive">{errors.first_name.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="last_name" className="block text-sm font-medium text-foreground mb-1.5">
                      Last Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      id="last_name"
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
                    <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
                      Email Address <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      {...register('email')}
                      className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                        errors.email ? 'border-destructive' : 'border-input'
                      }`}
                      placeholder="john.doe@school.edu"
                    />
                    {errors.email && (
                      <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      {...register('phone')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="+91 9876543210"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Account Details */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {/* Role Selection */}
                <div>
                  <label htmlFor="role" className="block text-sm font-medium text-foreground mb-1.5">
                    Role <span className="text-destructive">*</span>
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {CREATABLE_ROLES.map((role) => (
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
                        {(() => {
                          const RoleIcon = getRoleIcon(role)
                          return <RoleIcon className="w-8 h-8 text-muted-foreground" />
                        })()}
                        <span className="text-sm font-medium text-foreground">
                          {ROLE_DISPLAY_NAMES[role]}
                        </span>
                        {watchedValues.role === role && (
                          <Check className="absolute top-2 right-2 w-4 h-4 text-primary" />
                        )}
                      </label>
                    ))}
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
                        Username will be generated as <code className="bg-muted px-1 rounded">role_identifier</code> (e.g., student_2024001, parent_9876543210).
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
                          onClick={generateUsername}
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
                            onClick={setDefaultPassword}
                            className="text-xs text-primary hover:underline"
                          >
                            Use Default
                          </button>
                          <span className="text-muted-foreground">|</span>
                          <button
                            type="button"
                            onClick={generatePassword}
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
                            onClick={copyPassword}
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
            )}

            {/* Step 3: Role-specific Details */}
            {currentStep === 3 && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {(selectedRole === 'school_staff' || selectedRole === 'school_admin') && (
                  <>
                    <div className="flex items-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg">
                      <Briefcase className="w-5 h-5" />
                      <span className="text-sm font-medium">
                        {selectedRole === 'school_admin' ? 'Admin Information' : 'Staff Information'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Employee ID - Required for auto-generate */}
                      <div>
                        <label htmlFor="employee_id" className="block text-sm font-medium text-foreground mb-1.5">
                          Employee ID {autoGenerate && <span className="text-destructive">*</span>}
                        </label>
                        <input
                          type="text"
                          id="employee_id"
                          {...register('employee_id')}
                          className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                            errors.employee_id ? 'border-destructive' : 'border-input'
                          }`}
                          placeholder="e.g., EMP001"
                        />
                        {errors.employee_id && (
                          <p className="mt-1 text-sm text-destructive">{errors.employee_id.message}</p>
                        )}
                        {autoGenerate && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Username will be: <code className="bg-muted px-1 rounded">staff_{watchedValues.employee_id?.toLowerCase() || 'emp001'}</code>
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="department" className="block text-sm font-medium text-foreground mb-1.5">
                          Department
                        </label>
                        <select
                          id="department"
                          {...register('department')}
                          disabled={isLoadingData}
                          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50"
                        >
                          <option value="">Select Department</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                        {isLoadingData && (
                          <p className="mt-1 text-xs text-muted-foreground">Loading departments...</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="designation" className="block text-sm font-medium text-foreground mb-1.5">
                          Designation
                        </label>
                        <select
                          id="designation"
                          {...register('designation')}
                          disabled={isLoadingData}
                          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50"
                        >
                          <option value="">Select Designation</option>
                          {designations.map((desg) => (
                            <option key={desg.id} value={desg.id}>
                              {desg.name}
                            </option>
                          ))}
                        </select>
                        {isLoadingData && (
                          <p className="mt-1 text-xs text-muted-foreground">Loading designations...</p>
                        )}
                      </div>
                    </div>

                    {selectedRole === 'school_admin' && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-amber-800">Admin Account</h4>
                            <p className="text-sm text-amber-700 mt-1">
                              This user will have full administrative access to manage the school.
                              Ensure this is the intended user before proceeding.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="text-sm text-muted-foreground">
                      You can create a full employee profile with reporting structure after creating this user.
                    </p>
                  </>
                )}

                {selectedRole === 'student' && (
                  <>
                    <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg">
                      <GraduationCap className="w-5 h-5" />
                      <span className="text-sm font-medium">Student Information</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="admission_no" className="block text-sm font-medium text-foreground mb-1.5">
                          Admission Number {autoGenerate && <span className="text-destructive">*</span>}
                        </label>
                        <input
                          type="text"
                          id="admission_no"
                          {...register('admission_no')}
                          className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                            errors.admission_no ? 'border-destructive' : 'border-input'
                          }`}
                          placeholder="e.g., 2024001"
                        />
                        {errors.admission_no && (
                          <p className="mt-1 text-sm text-destructive">{errors.admission_no.message}</p>
                        )}
                        {autoGenerate && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Username will be: <code className="bg-muted px-1 rounded">student_{watchedValues.admission_no?.toLowerCase() || '2024001'}</code>
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="roll_no" className="block text-sm font-medium text-foreground mb-1.5">
                          Roll Number
                        </label>
                        <input
                          type="text"
                          id="roll_no"
                          {...register('roll_no')}
                          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                          placeholder="e.g., 15"
                        />
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      Student will need to be enrolled in a class after account creation.
                    </p>
                  </>
                )}

                {selectedRole === 'parent' && (
                  <>
                    <div className="flex items-center gap-2 p-3 bg-purple-50 text-purple-700 rounded-lg">
                      <Users className="w-5 h-5" />
                      <span className="text-sm font-medium">Parent Information</span>
                    </div>

                    {autoGenerate && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-amber-800">Phone Number Required</h4>
                            <p className="text-sm text-amber-700 mt-1">
                              For auto-generated credentials, a phone number is required. Please ensure it was entered in Step 1.
                            </p>
                            {watchedValues.phone ? (
                              <p className="text-sm text-amber-700 mt-2">
                                Username will be: <code className="bg-amber-100 px-1 rounded">parent_{watchedValues.phone.replace(/\D/g, '').slice(-10)}</code>
                              </p>
                            ) : (
                              <p className="text-sm text-red-600 mt-2 font-medium">
                                ⚠ No phone number provided. Please go back to Step 1.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <Users className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-purple-800">Parent Account</h4>
                          <p className="text-sm text-purple-700 mt-1">
                            After creating this account, you can link children (students) from the parent's profile page.
                            The parent will receive access to their children's academic information.
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Account Status */}
                <div className="pt-4 border-t border-border">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('is_active')}
                      className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
                    />
                    <div>
                      <span className="text-sm font-medium text-foreground">Active Account</span>
                      <p className="text-xs text-muted-foreground">User can log in immediately after creation</p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <span className="font-medium text-green-800">Ready to Create User</span>
                  </div>
                  <p className="text-sm text-green-700 mt-1">
                    Please review the information below and click "Create User" to proceed.
                  </p>
                </div>

                {/* Summary Card */}
                <div className="bg-muted/30 rounded-lg border border-border overflow-hidden">
                  <div className="p-4 border-b border-border bg-muted/50">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        {(() => {
                          const RoleIcon = getRoleIcon(selectedRole)
                          return <RoleIcon className="w-8 h-8 text-primary" />
                        })()}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">
                          {watchedValues.first_name} {watchedValues.last_name}
                        </h3>
                        <p className="text-sm text-muted-foreground">{watchedValues.email}</p>
                        <span className="inline-flex mt-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded">
                          {ROLE_DISPLAY_NAMES[selectedRole]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Username:</span>
                      {autoGenerate ? (
                        <p className="font-medium">
                          <span className="flex items-center gap-1">
                            <Wand2 className="w-3 h-3 text-primary" />
                            <span className="text-primary">Auto-generated</span>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {selectedRole === 'student' && `student_${watchedValues.admission_no || 'xxxxxx'}`}
                            {selectedRole === 'parent' && `parent_${watchedValues.phone?.replace(/\D/g, '').slice(-10) || 'xxxxxxxxxx'}`}
                            {(selectedRole === 'school_staff' || selectedRole === 'school_admin') && `staff_${watchedValues.employee_id?.toLowerCase() || 'empxxx'}`}
                          </span>
                        </p>
                      ) : (
                        <p className="font-medium">{watchedValues.username}</p>
                      )}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Password:</span>
                      {autoGenerate ? (
                        <p className="font-medium">
                          <span className="flex items-center gap-1">
                            <Wand2 className="w-3 h-3 text-primary" />
                            <span className="text-primary">Auto-generated</span>
                          </span>
                          <span className="text-xs text-muted-foreground">Secure 8-char password</span>
                        </p>
                      ) : (
                        <p className="font-medium font-mono">
                          {showPassword ? watchedValues.password : '••••••••'}
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="ml-2 text-primary"
                          >
                            {showPassword ? <EyeOff className="w-3 h-3 inline" /> : <Eye className="w-3 h-3 inline" />}
                          </button>
                        </p>
                      )}
                    </div>
                    {watchedValues.phone && (
                      <div>
                        <span className="text-muted-foreground">Phone:</span>
                        <p className="font-medium">{watchedValues.phone}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Status:</span>
                      <p className="font-medium">
                        {watchedValues.is_active ? (
                          <span className="text-green-600">Active</span>
                        ) : (
                          <span className="text-yellow-600">Inactive</span>
                        )}
                      </p>
                    </div>

                    {selectedRole === 'school_staff' && (
                      <>
                        {watchedValues.department && (
                          <div>
                            <span className="text-muted-foreground">Department:</span>
                            <p className="font-medium">
                              {departments.find(d => d.id === watchedValues.department)?.name || '-'}
                            </p>
                          </div>
                        )}
                        {watchedValues.designation && (
                          <div>
                            <span className="text-muted-foreground">Designation:</span>
                            <p className="font-medium">
                              {designations.find(d => d.id === watchedValues.designation)?.name || '-'}
                            </p>
                          </div>
                        )}
                      </>
                    )}

                    {selectedRole === 'student' && (
                      <>
                        {watchedValues.admission_no && (
                          <div>
                            <span className="text-muted-foreground">Admission No:</span>
                            <p className="font-medium">{watchedValues.admission_no}</p>
                          </div>
                        )}
                        {watchedValues.roll_no && (
                          <div>
                            <span className="text-muted-foreground">Roll No:</span>
                            <p className="font-medium">{watchedValues.roll_no}</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Auto-generate notice */}
                {autoGenerate && (
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                    <div className="flex items-start gap-3">
                      <Wand2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-foreground">Credentials will be generated</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          After creation, a modal will display the generated username and password.
                          Make sure to save or share these credentials as the password cannot be retrieved later.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Email Notification Option */}
                <div className="p-4 bg-muted/30 rounded-lg border border-border">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('send_welcome_email')}
                      className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50 mt-0.5"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-primary" />
                        <span className="text-sm font-medium text-foreground">Send Welcome Email</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        User will receive an email with login instructions and credentials
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-muted/30">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>

            {currentStep < STEPS.length ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="create-user-form"
                disabled={isSubmitting}
                className="px-6 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Creating...' : 'Create User'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Credentials Modal - shown after user creation with auto-generated credentials */}
      <CredentialsModal
        isOpen={showCredentials}
        onClose={() => {
          setShowCredentials(false)
          setCreatedCredentials(null)
        }}
        credentials={createdCredentials}
        title="New User Credentials"
      />
    </div>
  )
}

export type { CreateUserFormData }
