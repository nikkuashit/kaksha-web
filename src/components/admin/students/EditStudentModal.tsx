/**
 * EditStudentModal Component
 * Modal form for editing existing student information with photo upload
 */

import { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Loader2, Upload, User, Camera, CheckCircle, Clock } from 'lucide-react'
import { StudentCategoryFields } from '../campus/StudentCategoryFields'
import { useStudentCategory } from '../campus/useStudentCategory'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import type { Student, Section, AcademicYear, StudentUpdatePayload } from '../../../services/api/academicsApi'

const editStudentSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email').optional().or(z.literal('')),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  current_section: z.string().optional(), // Handle as string (UUID)
  academic_year: z.string().optional(), // UUID string
  phone: z.string().optional(),
  address_line1: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postal_code: z.string().optional(),
  roll_number: z.string().optional(),
  status: z.enum(['active', 'inactive', 'graduated', 'transferred']).optional(),
})

type EditStudentFormData = z.infer<typeof editStudentSchema>

interface EditStudentModalProps {
  isOpen: boolean
  student: Student | null
  onClose: () => void
  onSubmit: (id: string, data: StudentUpdatePayload) => Promise<Student>
  sections: Section[]
  academicYears: AcademicYear[]
  onPhotoUploaded?: () => void
}

export function EditStudentModal({
  isOpen,
  student,
  onClose,
  onSubmit,
  sections,
  academicYears,
  onPhotoUploaded,
}: EditStudentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const category = useStudentCategory(isOpen ? student?.id : null)

  // Photo upload state
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoUploadSuccess, setPhotoUploadSuccess] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditStudentFormData>({
    resolver: zodResolver(editStudentSchema),
  })

  // Populate form when student changes
  useEffect(() => {
    if (student && isOpen) {
      reset({
        first_name: student.first_name || '',
        last_name: student.last_name || '',
        email: student.email || '',
        date_of_birth: student.date_of_birth || '',
        gender: (student.gender as 'male' | 'female' | 'other' | '') || '',
        current_section: student.current_section || '',
        academic_year: student.academic_year || '',
        phone: student.phone || '',
        address_line1: student.address_line1 || '',
        city: student.city || '',
        state: student.state || '',
        postal_code: student.postal_code || '',
        roll_number: student.roll_number || '',
        status: student.status as 'active' | 'inactive' | 'graduated' | 'transferred',
      })
    }
  }, [student, isOpen, reset])

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image must be less than 5MB')
      return
    }

    setPhotoError(null)
    setSelectedPhoto(file)
    setPhotoUploadSuccess(false)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  // Handle photo upload
  const handlePhotoUpload = async () => {
    if (!selectedPhoto || !student) return

    setIsUploadingPhoto(true)
    setPhotoError(null)

    try {
      // Pass student's academic_year if available
      await academicsService.uploadStudentPhoto(
        student.id,
        selectedPhoto,
        student.academic_year ?? undefined
      )
      setPhotoUploadSuccess(true)
      setSelectedPhoto(null)
      // Notify parent to refresh student data
      onPhotoUploaded?.()
    } catch (error: unknown) {
      // Handle axios errors properly
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const axiosError = error as any
      if (axiosError?.response?.data?.detail) {
        setPhotoError(axiosError.response.data.detail)
      } else if (axiosError?.response?.data?.error) {
        setPhotoError(axiosError.response.data.error)
      } else if (axiosError?.message) {
        setPhotoError(axiosError.message)
      } else {
        setPhotoError('Failed to upload photo. Please try again.')
      }
      console.error('Photo upload error:', error)
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const handleFormSubmit = async (data: EditStudentFormData) => {
    if (!student) return

    setServerError(null)
    if (category.error) {
      setServerError('RTE reference number is required for RTE students.')
      return
    }
    setIsSubmitting(true)
    try {
      // Clean up empty strings and convert string IDs to numbers
      const payload: StudentUpdatePayload = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email || undefined,
        date_of_birth: data.date_of_birth || undefined,
        gender: data.gender || undefined,
        current_section: data.current_section || undefined,
        academic_year: data.academic_year || undefined,
        phone: data.phone || undefined,
        address_line1: data.address_line1 || undefined,
        city: data.city || undefined,
        state: data.state || undefined,
        postal_code: data.postal_code || undefined,
        roll_number: data.roll_number || undefined,
        status: data.status || undefined,
      }

      // Remove undefined keys to avoid sending them
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([, v]) => v !== undefined)
      ) as StudentUpdatePayload

      await onSubmit(student.id, cleanPayload)
      try {
        await category.save(student.id)
      } catch {
        toast.warning('Student saved, but the admission category could not be saved.')
      }
      handleClose()
    } catch (error: unknown) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Failed to update student. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    reset()
    setServerError(null)
    setSelectedPhoto(null)
    setPhotoPreview(null)
    setPhotoError(null)
    setPhotoUploadSuccess(false)
    onClose()
  }

  if (!isOpen || !student) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-[95vw] max-w-5xl max-h-[90dvh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <h2 className="text-xl font-semibold text-foreground">
            Edit Student: {student.first_name} {student.last_name}
          </h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="px-6 py-4 overflow-y-auto flex-1">
          {serverError && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <div className="mb-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium">Admission Number:</span> {student.admission_number}
            </p>
          </div>

          <form id="edit-student-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            {/* Photo Section */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Student Photo</h3>
              <div className="flex items-start gap-6">
                {/* Current/Preview Photo */}
                <div className="flex-shrink-0">
                  <div className="w-32 h-32 rounded-lg border-2 border-dashed border-input overflow-hidden bg-muted/30 flex items-center justify-center">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Photo preview"
                        className="w-full h-full object-cover"
                      />
                    ) : student?.current_photo?.image_url ? (
                      <img
                        src={student.current_photo.image_url}
                        alt={`${student.first_name} ${student.last_name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : student?.photo ? (
                      <img
                        src={student.photo}
                        alt={`${student.first_name} ${student.last_name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-12 h-12 text-muted-foreground" />
                    )}
                  </div>
                  {student?.photo_pending_approval && (
                    <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                      <Clock className="w-3 h-3" />
                      <span>Pending approval</span>
                    </div>
                  )}
                </div>

                {/* Upload Controls */}
                <div className="flex-1 space-y-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept="image/*"
                    className="hidden"
                  />

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-foreground border border-input rounded-lg hover:bg-muted transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      {photoPreview ? 'Change Photo' : 'Select Photo'}
                    </button>

                    {selectedPhoto && !photoUploadSuccess && (
                      <button
                        type="button"
                        onClick={handlePhotoUpload}
                        disabled={isUploadingPhoto}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        {isUploadingPhoto ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        {isUploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                      </button>
                    )}
                  </div>

                  {photoUploadSuccess && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      <span>Photo uploaded successfully! It will be visible after admin approval.</span>
                    </div>
                  )}

                  {photoError && (
                    <p className="text-sm text-destructive">{photoError}</p>
                  )}

                  <p className="text-xs text-muted-foreground">
                    Passport size photo recommended. Max 5MB. JPG, PNG, or GIF.
                  </p>
                </div>
              </div>
            </div>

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
                    Section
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
                  <label htmlFor="roll_number" className="block text-sm font-medium text-foreground mb-1.5">
                    Roll Number
                  </label>
                  <input
                    type="text"
                    id="roll_number"
                    {...register('roll_number')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    placeholder="e.g., 01"
                  />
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

                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-foreground mb-1.5">
                    Status
                  </label>
                  <select
                    id="status"
                    {...register('status')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="graduated">Graduated</option>
                    <option value="transferred">Transferred</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Address Information</h3>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="address_line1" className="block text-sm font-medium text-foreground mb-1.5">
                    Address
                  </label>
                  <textarea
                    id="address_line1"
                    {...register('address_line1')}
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
                    <label htmlFor="postal_code" className="block text-sm font-medium text-foreground mb-1.5">
                      PIN Code
                    </label>
                    <input
                      type="text"
                      id="postal_code"
                      {...register('postal_code')}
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

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30 flex-shrink-0">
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
            form="edit-student-form"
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
