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
import {
  X,
  Loader2,
  User,
  Lock,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
} from 'lucide-react'
import { departmentApi, designationApi, employeeApi } from '../../../services/api/hrApi'
import type { Department, Designation, EmployeeProfile } from '../../../types/hr.types'
import type { CreateUserResponse } from '../../../types/auth.types'
import { toast } from 'sonner'
import { CredentialsModal, type UserCredentials } from './CredentialsModal'
import { FormStepWizard, type WizardStep } from '../admissions/FormStepWizard'
import {
  createUserSchema,
  DEFAULT_PASSWORD,
  type CreateUserFormData,
  type UserWizardStep,
} from './userFormTypes'
import { BasicInfoStep, AccountStep, RoleDetailsStep, ReviewStep } from './steps'

interface CreateUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateUserFormData) => Promise<CreateUserResponse>
}

const STEPS: UserWizardStep[] = [
  { id: 1, title: 'Basic Info', icon: User, description: 'Name and contact details' },
  { id: 2, title: 'Account', icon: Lock, description: 'Credentials and role' },
  { id: 3, title: 'Role Details', icon: Briefcase, description: 'Role-specific information' },
  { id: 4, title: 'Review', icon: CheckCircle2, description: 'Confirm and create' },
]

// Convert to WizardStep format for FormStepWizard
const wizardSteps: WizardStep[] = STEPS.map(step => ({
  id: step.id,
  title: step.title,
  icon: step.icon,
  description: step.description,
}))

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
  const [employees, setEmployees] = useState<EmployeeProfile[]>([])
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
      auto_generate_credentials: true,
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

  // Fetch departments, designations, and employees
  const fetchReferenceData = useCallback(async () => {
    setIsLoadingData(true)
    try {
      const [deptData, desgData, empData] = await Promise.all([
        departmentApi.getAll({ is_active: true }),
        designationApi.getAll(),
        employeeApi.getAll(),
      ])
      // Handle both array and paginated response formats
      const deptArray = Array.isArray(deptData) ? deptData : (deptData as unknown as { results: Department[] }).results || []
      const desgArray = Array.isArray(desgData) ? desgData : (desgData as unknown as { results: Designation[] }).results || []
      const empArray = Array.isArray(empData) ? empData : (empData as unknown as { results: EmployeeProfile[] }).results || []
      setDepartments(deptArray)
      setDesignations(desgArray.filter(d => d.is_active))
      setEmployees(empArray)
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

    password += chars.charAt(Math.floor(Math.random() * 26))
    password += chars.charAt(26 + Math.floor(Math.random() * 26))
    password += chars.charAt(52 + Math.floor(Math.random() * 8))
    password += specials.charAt(Math.floor(Math.random() * specials.length))

    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }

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
        if (selectedRole === 'school_staff') {
          return await trigger(['department', 'designation'])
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

  if (!isOpen) return null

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
        <FormStepWizard steps={wizardSteps} currentStep={currentStep} accentColor="primary" />

        {/* Content */}
        <div className="px-6 py-6 overflow-y-auto max-h-[calc(90vh-280px)]">
          {serverError && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <form id="create-user-form" onSubmit={handleSubmit(handleFormSubmit)}>
            {currentStep === 1 && (
              <BasicInfoStep register={register} errors={errors} />
            )}

            {currentStep === 2 && (
              <AccountStep
                register={register}
                errors={errors}
                watch={watch}
                setValue={setValue}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                showConfirmPassword={showConfirmPassword}
                setShowConfirmPassword={setShowConfirmPassword}
                passwordCopied={passwordCopied}
                onGenerateUsername={generateUsername}
                onGeneratePassword={generatePassword}
                onSetDefaultPassword={setDefaultPassword}
                onCopyPassword={copyPassword}
              />
            )}

            {currentStep === 3 && (
              <RoleDetailsStep
                register={register}
                errors={errors}
                selectedRole={selectedRole}
                autoGenerate={autoGenerate}
                watchedValues={watchedValues}
                departments={departments}
                designations={designations}
                employees={employees}
                isLoadingData={isLoadingData}
              />
            )}

            {currentStep === 4 && (
              <ReviewStep
                register={register}
                watchedValues={watchedValues}
                selectedRole={selectedRole}
                autoGenerate={autoGenerate}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                departments={departments}
                designations={designations}
                employees={employees}
              />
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

      {/* Credentials Modal */}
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
