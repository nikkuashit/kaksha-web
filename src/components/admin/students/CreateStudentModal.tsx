/**
 * CreateStudentModal Component
 * Modal form for creating new students with auto-generated credentials
 */

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2, Copy, Check } from 'lucide-react'
import { StudentCategoryFields } from '../campus/StudentCategoryFields'
import { useStudentCategory } from '../campus/useStudentCategory'
import { toast } from 'sonner'
import type { Section, AcademicYear, StudentCreatePayload, StudentCreateResponse } from '../../../services/api/academicsApi'

const createStudentSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  current_section: z.string({ message: 'Section is required' }).min(1, 'Section is required'),
  academic_year: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
})

type CreateStudentFormData = z.infer<typeof createStudentSchema>

interface CreateStudentModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: StudentCreatePayload) => Promise<StudentCreateResponse>
  sections: Section[]
  academicYears: AcademicYear[]
  currentAcademicYear?: AcademicYear
}

export function CreateStudentModal({
  isOpen,
  onClose,
  onSubmit,
  sections,
  academicYears,
  currentAcademicYear,
}: CreateStudentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [createdStudent, setCreatedStudent] = useState<StudentCreateResponse | null>(null)
  const category = useStudentCategory()
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateStudentFormData>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      gender: '',
      academic_year: currentAcademicYear?.id,
    },
  })

  // Set default academic year when it loads
  useEffect(() => {
    if (currentAcademicYear) {
      setValue('academic_year', currentAcademicYear.id)
    }
  }, [currentAcademicYear, setValue])

  const handleFormSubmit = async (data: CreateStudentFormData) => {
    setServerError(null)
    if (category.error) {
      setServerError('RTE reference number is required for RTE students.')
      return
    }
    setIsSubmitting(true)
    try {
      const payload: StudentCreatePayload = {
        ...data,
        gender: data.gender || undefined,
      }
      const result = await onSubmit(payload)
      try {
        await category.save(result.id)
      } catch {
        toast.warning('Student created, but the admission category could not be saved. Set it from Edit.')
      }
      setCreatedStudent(result)
    } catch (error: unknown) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Failed to create student. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    reset()
    category.reset()
    setServerError(null)
    setCreatedStudent(null)
    onClose()
  }

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  if (!isOpen) {return null}

  // Show success screen with credentials
  if (createdStudent) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
        <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
          <div className="px-6 py-4 border-b border-border bg-green-50">
            <h2 className="text-xl font-semibold text-green-800">Student Created Successfully!</h2>
          </div>
          <div className="px-6 py-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              The student account has been created. Please share the following credentials with the student:
            </p>

            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Student Name</p>
                <p className="font-medium text-foreground">
                  {createdStudent.first_name} {createdStudent.last_name}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Admission Number</p>
                <p className="font-medium text-foreground">{createdStudent.admission_number}</p>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">Login Credentials</p>

                <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-border mb-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Username</p>
                    <p className="font-mono font-medium text-foreground">
                      {createdStudent.user_credentials?.username}
                    </p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(createdStudent.user_credentials?.username || '', 'username')}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Copy username"
                  >
                    {copiedField === 'username' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">Password</p>
                    <p className="font-mono font-medium text-foreground">
                      {createdStudent.user_credentials?.password}
                    </p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(createdStudent.user_credentials?.password || '', 'password')}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Copy password"
                  >
                    {copiedField === 'password' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <strong>Note:</strong> The student will be prompted to change their password on first login.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
            <button
              onClick={handleClose}
              className="px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Add New Student</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90dvh-140px)]">
          {serverError && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              Username and password will be auto-generated based on the student's name.
              The student will need to change their password on first login.
            </p>
          </div>

          <form id="create-student-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first_name" className="block text-sm font-medium text-foreground mb-1.5">
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="first_name"
                    {...register('first_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.first_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Enter first name"
                  />
                  {errors.first_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.first_name.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="last_name" className="block text-sm font-medium text-foreground mb-1.5">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="last_name"
                    {...register('last_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.last_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Enter last name"
                  />
                  {errors.last_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.last_name.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="email"
                    {...register('email')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.email ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="student@example.com"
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

                <div>
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-foreground mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    id="date_of_birth"
                    {...register('date_of_birth')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-foreground mb-1.5">
                    Gender
                  </label>
                  <select
                    id="gender"
                    {...register('gender')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Academic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="current_section" className="block text-sm font-medium text-foreground mb-1.5">
                    Section *
                  </label>
                  <select
                    id="current_section"
                    {...register('current_section')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors.current_section ? 'border-destructive' : 'border-input'
                    }`}
                  >
                    <option value="">Select section</option>
                    {sections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.full_name}
                      </option>
                    ))}
                  </select>
                  {errors.current_section && (
                    <p className="mt-1 text-sm text-destructive">{errors.current_section.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="academic_year" className="block text-sm font-medium text-foreground mb-1.5">
                    Academic Year
                  </label>
                  <select
                    id="academic_year"
                    {...register('academic_year')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="">Select academic year</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} {year.is_current && '(Current)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Address Information</h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="address" className="block text-sm font-medium text-foreground mb-1.5">
                    Address
                  </label>
                  <textarea
                    id="address"
                    {...register('address')}
                    rows={2}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                    placeholder="Enter address"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="city" className="block text-sm font-medium text-foreground mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      id="city"
                      {...register('city')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="City"
                    />
                  </div>

                  <div>
                    <label htmlFor="state" className="block text-sm font-medium text-foreground mb-1.5">
                      State
                    </label>
                    <input
                      type="text"
                      id="state"
                      {...register('state')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="State"
                    />
                  </div>

                  <div>
                    <label htmlFor="pincode" className="block text-sm font-medium text-foreground mb-1.5">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      id="pincode"
                      {...register('pincode')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      placeholder="123456"
                    />
                  </div>
                </div>
              </div>
            </div>
            <StudentCategoryFields value={category.value} onChange={category.setValue} />
          </form>
        </div>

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
            form="create-student-form"
            disabled={isSubmitting}
            className="px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? 'Creating...' : 'Create Student'}
          </button>
        </div>
      </div>
    </div>
  )
}

export type { CreateStudentFormData }
