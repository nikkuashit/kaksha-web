/**
 * Admission Types - Types and schema for student admission form
 */

import { z } from 'zod'

// Validation schema
export const admissionSchema = z.object({
  // Student info
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  blood_group: z.string().optional(),
  current_section: z.string({ message: 'Section is required' }).min(1, 'Section is required'),
  academic_year: z.string().optional(),
  phone: z.string().optional().refine((v) => !v || v.replace(/\D/g, '').length >= 10, 'Enter a valid phone number (at least 10 digits)'),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional().refine((v) => !v || /^\d{6}$/.test(v.trim()), 'PIN code must be 6 digits'),
  // Parent options
  parent_option: z.enum(['create', 'link', 'skip']),
  // New parent info (when create)
  parent_first_name: z.string().optional(),
  parent_last_name: z.string().optional(),
  parent_email: z.string().optional(),
  parent_phone: z.string().optional(),
  parent_relation: z.enum(['father', 'mother', 'guardian', '']).optional(),
  parent_occupation: z.string().optional(),
  // Existing parent (when link)
  existing_parent_id: z.string().optional(),
}).refine((data) => {
  if (data.parent_option === 'create') {
    return data.parent_first_name && data.parent_first_name.length > 0
  }
  return true
}, {
  message: 'Parent first name is required',
  path: ['parent_first_name'],
}).refine((data) => {
  if (data.parent_option === 'create') {
    return data.parent_last_name && data.parent_last_name.length > 0
  }
  return true
}, {
  message: 'Parent last name is required',
  path: ['parent_last_name'],
}).refine((data) => {
  if (data.parent_option === 'create') {
    return data.parent_phone && data.parent_phone.length >= 10
  }
  return true
}, {
  message: 'Parent phone number is required (min 10 digits)',
  path: ['parent_phone'],
}).refine((data) => {
  if (data.parent_option === 'link') {
    return data.existing_parent_id !== undefined
  }
  return true
}, {
  message: 'Please select an existing parent',
  path: ['existing_parent_id'],
})

export type AdmissionFormData = z.infer<typeof admissionSchema>

export interface ExistingParent {
  id: string
  name: string
  phone: string
  email?: string
  children_count: number
}

export interface WizardStepInfo {
  id: number
  title: string
  description: string
}
