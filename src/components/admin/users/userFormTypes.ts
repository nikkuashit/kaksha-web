/**
 * User Form Types - Types and schema for create user form
 */

import { z } from 'zod'
import type { LucideIcon } from 'lucide-react'
import type { Department, Designation, EmployeeProfile } from '../../../types/hr.types'
import type { UseFormRegister, FieldErrors, UseFormWatch, UseFormSetValue } from 'react-hook-form'

// Schema with conditional validation based on auto_generate_credentials
export const createUserSchema = z.object({
  email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  username: z.string().optional(),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  role: z.enum(['school_admin', 'school_staff', 'counsellor', 'clerk', 'accountant', 'nurse', 'parent'] as const),
  phone: z.string().optional(),
  is_active: z.boolean(),
  // Auto-generation option
  auto_generate_credentials: z.boolean(),
  // Staff-specific fields
  department: z.string().optional(),
  designation: z.string().optional(),
  employee_id: z.string().optional(),
  reports_to: z.string().optional(), // Supervisor UUID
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
  if (data.auto_generate_credentials && (data.role === 'school_staff' || data.role === 'school_admin' || data.role === 'counsellor' || data.role === 'clerk' || data.role === 'accountant' || data.role === 'nurse')) {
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
})

export type CreateUserFormData = z.infer<typeof createUserSchema>

export const DEFAULT_PASSWORD = 'Welcome@123'

export interface UserWizardStep {
  id: number
  title: string
  icon: LucideIcon
  description: string
}

// Props types for step components
export interface BasicInfoStepProps {
  register: UseFormRegister<CreateUserFormData>
  errors: FieldErrors<CreateUserFormData>
}

export interface AccountStepProps {
  register: UseFormRegister<CreateUserFormData>
  errors: FieldErrors<CreateUserFormData>
  watch: UseFormWatch<CreateUserFormData>
  setValue: UseFormSetValue<CreateUserFormData>
  showPassword: boolean
  setShowPassword: (show: boolean) => void
  showConfirmPassword: boolean
  setShowConfirmPassword: (show: boolean) => void
  passwordCopied: boolean
  onGenerateUsername: () => void
  onGeneratePassword: () => void
  onSetDefaultPassword: () => void
  onCopyPassword: () => void
}

export interface RoleDetailsStepProps {
  register: UseFormRegister<CreateUserFormData>
  errors: FieldErrors<CreateUserFormData>
  selectedRole: CreateUserFormData['role']
  autoGenerate: boolean
  watchedValues: Partial<CreateUserFormData>
  departments: Department[]
  designations: Designation[]
  employees: EmployeeProfile[]
  isLoadingData: boolean
}

export interface ReviewStepProps {
  register: UseFormRegister<CreateUserFormData>
  watchedValues: Partial<CreateUserFormData>
  selectedRole: CreateUserFormData['role']
  autoGenerate: boolean
  showPassword: boolean
  setShowPassword: (show: boolean) => void
  departments: Department[]
  designations: Designation[]
  employees: EmployeeProfile[]
}
