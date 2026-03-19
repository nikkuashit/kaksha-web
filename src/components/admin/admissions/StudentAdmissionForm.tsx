/**
 * StudentAdmissionForm Component
 * Comprehensive student admission form with parent account linking
 * Features:
 * - Student personal information
 * - Academic information (class, academic year)
 * - Parent/Guardian information with options to:
 *   - Create new parent account
 *   - Link to existing parent
 *   - Skip parent linking
 * - Auto-generated credentials for both student and parent
 */

import { useState, useEffect, useCallback } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Loader2,
  User,
  Users,
  GraduationCap,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Check,
  Search,
  UserPlus,
  Link2,
  X,
  AlertCircle,
  Camera,
  Upload,
} from 'lucide-react'
import {
  academicsService,
  type Class,
  type AcademicYear,
  type AdmissionPayload,
  type AdmissionResponse,
} from '../../../services/api/academicsApi'
import { toast } from 'sonner'

// Validation schema
const admissionSchema = z.object({
  // Student info
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  date_of_birth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other', '']).optional(),
  blood_group: z.string().optional(),
  current_class: z.number({ message: 'Class is required' }),
  academic_year: z.number().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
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
  existing_parent_id: z.number().optional(),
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

type AdmissionFormData = z.infer<typeof admissionSchema>

interface ExistingParent {
  id: number
  name: string
  phone: string
  email?: string
  children_count: number
}

interface StudentAdmissionFormProps {
  classes: Class[]
  academicYears: AcademicYear[]
  currentAcademicYear?: AcademicYear
  onSuccess: (response: AdmissionResponse) => void
  onCancel: () => void
}

const STEPS = [
  { id: 1, title: 'Student Info', icon: User, description: 'Personal details' },
  { id: 2, title: 'Academics', icon: GraduationCap, description: 'Class & academic year' },
  { id: 3, title: 'Address', icon: MapPin, description: 'Contact & address' },
  { id: 4, title: 'Parent/Guardian', icon: Users, description: 'Link or create parent' },
]

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export function StudentAdmissionForm({
  classes,
  academicYears,
  currentAcademicYear,
  onSuccess,
  onCancel,
}: StudentAdmissionFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  // Parent search state
  const [parentSearchQuery, setParentSearchQuery] = useState('')
  const [parentSearchResults, setParentSearchResults] = useState<ExistingParent[]>([])
  const [isSearchingParents, setIsSearchingParents] = useState(false)
  const [selectedParent, setSelectedParent] = useState<ExistingParent | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<AdmissionFormData>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      gender: '',
      academic_year: currentAcademicYear?.id,
      parent_option: 'create',
      parent_relation: '',
    },
  })

  const watchedValues = watch()
  const parentOption = watchedValues.parent_option

  // Set default academic year
  useEffect(() => {
    if (currentAcademicYear) {
      setValue('academic_year', currentAcademicYear.id)
    }
  }, [currentAcademicYear, setValue])

  // Search for existing parents
  const searchParents = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setParentSearchResults([])
      return
    }

    setIsSearchingParents(true)
    try {
      const results = await academicsService.getParentsForLinking(query)
      setParentSearchResults(results)
    } catch (error) {
      console.error('Failed to search parents:', error)
      setParentSearchResults([])
    } finally {
      setIsSearchingParents(false)
    }
  }, [])

  // Debounced parent search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (parentOption === 'link') {
        searchParents(parentSearchQuery)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [parentSearchQuery, parentOption, searchParents])

  // Handle photo file selection
  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        toast.error('Please select a JPEG or PNG image')
        return
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB')
        return
      }
      setPhotoFile(file)
      // Create preview URL
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  // Remove selected photo
  const removePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
  }

  // Validate current step
  const validateStep = async (step: number): Promise<boolean> => {
    switch (step) {
      case 1:
        return await trigger(['first_name', 'last_name', 'email', 'date_of_birth', 'gender', 'blood_group'])
      case 2:
        return await trigger(['current_class', 'academic_year'])
      case 3:
        return await trigger(['phone', 'address', 'city', 'state', 'pincode'])
      case 4:
        if (parentOption === 'create') {
          return await trigger(['parent_first_name', 'parent_last_name', 'parent_phone', 'parent_relation'])
        }
        if (parentOption === 'link') {
          return await trigger(['existing_parent_id'])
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

  const handleFormSubmit = async (data: AdmissionFormData) => {
    setServerError(null)
    setIsSubmitting(true)

    try {
      const payload: AdmissionPayload = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email || undefined,
        date_of_birth: data.date_of_birth || undefined,
        gender: data.gender as 'male' | 'female' | 'other' | undefined,
        blood_group: data.blood_group || undefined,
        current_class: data.current_class,
        academic_year: data.academic_year,
        phone: data.phone || undefined,
        address: data.address || undefined,
        city: data.city || undefined,
        state: data.state || undefined,
        pincode: data.pincode || undefined,
      }

      // Handle parent options
      if (data.parent_option === 'create') {
        payload.create_parent_account = true
        payload.parent_info = {
          first_name: data.parent_first_name!,
          last_name: data.parent_last_name!,
          email: data.parent_email || undefined,
          phone: data.parent_phone!,
          relation: data.parent_relation as 'father' | 'mother' | 'guardian',
          occupation: data.parent_occupation || undefined,
        }
      } else if (data.parent_option === 'link') {
        payload.link_existing_parent = data.existing_parent_id
      }

      const response = await academicsService.admitStudent(payload)

      // Upload photo if provided
      if (photoFile && response.student.id) {
        try {
          const academicYearId = data.academic_year || currentAcademicYear?.id
          if (academicYearId) {
            await academicsService.uploadStudentPhoto({
              studentId: response.student.id,
              academicYearId,
              file: photoFile
            })
            toast.success('Student admitted and photo uploaded successfully! Photo pending approval.')
          } else {
            toast.success('Student admitted successfully! Photo upload skipped (no academic year).')
          }
        } catch (photoError) {
          console.error('Photo upload failed:', photoError)
          toast.warning('Student admitted, but photo upload failed. You can upload later from student profile.')
        }
      } else {
        toast.success('Student admitted successfully!')
      }

      onSuccess(response)
    } catch (error: unknown) {
      if (error instanceof Error) {
        setServerError(error.message)
      } else {
        setServerError('Failed to admit student. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectExistingParent = (parent: ExistingParent) => {
    setSelectedParent(parent)
    setValue('existing_parent_id', parent.id)
    setParentSearchQuery('')
    setParentSearchResults([])
  }

  const clearSelectedParent = () => {
    setSelectedParent(null)
    setValue('existing_parent_id', undefined)
  }

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-gradient-to-r from-green-50 to-transparent">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">New Student Admission</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].description}
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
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
                        ? 'bg-green-600 text-white ring-4 ring-green-200'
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
                      isActive ? 'text-green-600' : isCompleted ? 'text-green-600' : 'text-muted-foreground'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-12 h-0.5 mx-2 mt-[-18px] ${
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
      <div className="px-6 py-6 max-h-[calc(100vh-380px)] overflow-y-auto">
        {serverError && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{serverError}</p>
          </div>
        )}

        <form id="admission-form" onSubmit={handleSubmit(handleFormSubmit)}>
          {/* Step 1: Student Personal Information */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Photo Upload Section */}
              <div className="flex items-start gap-6 pb-4 border-b border-border">
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    {photoPreview ? (
                      <div className="relative w-32 h-32 rounded-lg overflow-hidden border-2 border-green-500 shadow-lg">
                        <img
                          src={photoPreview}
                          alt="Student photo preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="w-32 h-32 rounded-lg border-2 border-dashed border-input hover:border-green-400 bg-muted/50 flex flex-col items-center justify-center cursor-pointer transition-colors">
                        <Camera className="w-8 h-8 text-muted-foreground mb-2" />
                        <span className="text-xs text-muted-foreground text-center px-2">Click to upload photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png"
                          onChange={handlePhotoChange}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                  {!photoPreview && (
                    <p className="text-xs text-muted-foreground text-center max-w-[140px]">
                      JPEG/PNG, max 5MB
                    </p>
                  )}
                </div>
                <div className="flex-1 pt-2">
                  <h4 className="font-medium text-foreground mb-1.5 flex items-center gap-2">
                    <Upload className="w-4 h-4 text-green-600" />
                    Student Photo
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Upload a clear passport-sized photo. The photo will be submitted for approval after admission.
                  </p>
                  {photoFile && (
                    <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                      <Check className="w-4 h-4" />
                      Photo selected: {photoFile.name}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    First Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('first_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                      errors.first_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Enter first name"
                    autoFocus
                  />
                  {errors.first_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.first_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Last Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('last_name')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                      errors.last_name ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="Enter last name"
                  />
                  {errors.last_name && (
                    <p className="mt-1 text-sm text-destructive">{errors.last_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    {...register('date_of_birth')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Gender
                  </label>
                  <select
                    {...register('gender')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Blood Group
                  </label>
                  <select
                    {...register('blood_group')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                  >
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    {...register('email')}
                    className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                      errors.email ? 'border-destructive' : 'border-input'
                    }`}
                    placeholder="student@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Academic Information */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  <strong>Note:</strong> An admission number will be auto-generated.
                  The student's username will be <code className="bg-green-100 px-1 rounded">student_[admission_number]</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Class <span className="text-destructive">*</span>
                  </label>
                  <Controller
                    name="current_class"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                        className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                          errors.current_class ? 'border-destructive' : 'border-input'
                        }`}
                      >
                        <option value="">Select class</option>
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                  {errors.current_class && (
                    <p className="mt-1 text-sm text-destructive">{errors.current_class.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Academic Year
                  </label>
                  <Controller
                    name="academic_year"
                    control={control}
                    render={({ field }) => (
                      <select
                        {...field}
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                        className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                      >
                        <option value="">Select academic year</option>
                        {academicYears.map((year) => (
                          <option key={year.id} value={year.id}>
                            {year.name} {year.is_current && '(Current)'}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Address Information */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    {...register('phone')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                    placeholder="+91 9876543210"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Address
                </label>
                <textarea
                  {...register('address')}
                  rows={2}
                  className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all resize-none"
                  placeholder="Enter full address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    {...register('city')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                    placeholder="City"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    State
                  </label>
                  <input
                    type="text"
                    {...register('state')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                    placeholder="State"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    {...register('pincode')}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                    placeholder="123456"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Parent/Guardian Information */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Parent Option Selection */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">
                  Parent/Guardian Account
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label
                    className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-green-400 ${
                      parentOption === 'create'
                        ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                        : 'border-input'
                    }`}
                  >
                    <input
                      type="radio"
                      {...register('parent_option')}
                      value="create"
                      className="sr-only"
                    />
                    <UserPlus className="w-8 h-8 text-green-600 mb-2" />
                    <span className="font-medium text-sm">Create New</span>
                    <span className="text-xs text-muted-foreground text-center mt-1">
                      Create parent account
                    </span>
                    {parentOption === 'create' && (
                      <Check className="absolute top-2 right-2 w-4 h-4 text-green-600" />
                    )}
                  </label>

                  <label
                    className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-400 ${
                      parentOption === 'link'
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-input'
                    }`}
                  >
                    <input
                      type="radio"
                      {...register('parent_option')}
                      value="link"
                      className="sr-only"
                    />
                    <Link2 className="w-8 h-8 text-blue-600 mb-2" />
                    <span className="font-medium text-sm">Link Existing</span>
                    <span className="text-xs text-muted-foreground text-center mt-1">
                      Link to sibling's parent
                    </span>
                    {parentOption === 'link' && (
                      <Check className="absolute top-2 right-2 w-4 h-4 text-blue-600" />
                    )}
                  </label>

                  <label
                    className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-gray-400 ${
                      parentOption === 'skip'
                        ? 'border-gray-500 bg-gray-50 ring-2 ring-gray-200'
                        : 'border-input'
                    }`}
                  >
                    <input
                      type="radio"
                      {...register('parent_option')}
                      value="skip"
                      className="sr-only"
                    />
                    <X className="w-8 h-8 text-gray-500 mb-2" />
                    <span className="font-medium text-sm">Skip</span>
                    <span className="text-xs text-muted-foreground text-center mt-1">
                      Add parent later
                    </span>
                    {parentOption === 'skip' && (
                      <Check className="absolute top-2 right-2 w-4 h-4 text-gray-600" />
                    )}
                  </label>
                </div>
              </div>

              {/* Create New Parent Form */}
              {parentOption === 'create' && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg space-y-4">
                  <h4 className="font-medium text-green-800 flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    New Parent/Guardian Details
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        First Name <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="text"
                        {...register('parent_first_name')}
                        className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                          errors.parent_first_name ? 'border-destructive' : 'border-input'
                        }`}
                        placeholder="Parent first name"
                      />
                      {errors.parent_first_name && (
                        <p className="mt-1 text-sm text-destructive">{errors.parent_first_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Last Name <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="text"
                        {...register('parent_last_name')}
                        className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                          errors.parent_last_name ? 'border-destructive' : 'border-input'
                        }`}
                        placeholder="Parent last name"
                      />
                      {errors.parent_last_name && (
                        <p className="mt-1 text-sm text-destructive">{errors.parent_last_name.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Phone Number <span className="text-destructive">*</span>
                      </label>
                      <input
                        type="tel"
                        {...register('parent_phone')}
                        className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                          errors.parent_phone ? 'border-destructive' : 'border-input'
                        }`}
                        placeholder="+91 9876543210"
                      />
                      {errors.parent_phone && (
                        <p className="mt-1 text-sm text-destructive">{errors.parent_phone.message}</p>
                      )}
                      <p className="mt-1 text-xs text-muted-foreground">
                        Username: <code className="bg-green-100 px-1 rounded">parent_[phone]</code>
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Relation
                      </label>
                      <select
                        {...register('parent_relation')}
                        className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                      >
                        <option value="">Select relation</option>
                        <option value="father">Father</option>
                        <option value="mother">Mother</option>
                        <option value="guardian">Guardian</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        {...register('parent_email')}
                        className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                        placeholder="parent@example.com"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1.5">
                        Occupation
                      </label>
                      <input
                        type="text"
                        {...register('parent_occupation')}
                        className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                        placeholder="e.g., Teacher, Engineer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Link Existing Parent */}
              {parentOption === 'link' && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
                  <h4 className="font-medium text-blue-800 flex items-center gap-2">
                    <Link2 className="w-4 h-4" />
                    Link to Existing Parent
                  </h4>

                  {selectedParent ? (
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <Users className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{selectedParent.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {selectedParent.phone} • {selectedParent.children_count} child(ren)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearSelectedParent}
                        className="p-2 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                          type="text"
                          value={parentSearchQuery}
                          onChange={(e) => setParentSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                          placeholder="Search by name or phone..."
                        />
                        {isSearchingParents && (
                          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                        )}
                      </div>

                      {parentSearchResults.length > 0 && (
                        <div className="max-h-48 overflow-y-auto space-y-2">
                          {parentSearchResults.map((parent) => (
                            <button
                              key={parent.id}
                              type="button"
                              onClick={() => selectExistingParent(parent)}
                              className="w-full flex items-center justify-between p-3 bg-white rounded-lg border border-input hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                  <Users className="w-4 h-4 text-blue-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm text-foreground">{parent.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {parent.phone} {parent.email && `• ${parent.email}`}
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {parent.children_count} child(ren)
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {parentSearchQuery.length >= 2 && parentSearchResults.length === 0 && !isSearchingParents && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No parents found matching "{parentSearchQuery}"
                        </p>
                      )}
                    </>
                  )}

                  {errors.existing_parent_id && (
                    <p className="text-sm text-destructive">{errors.existing_parent_id.message}</p>
                  )}
                </div>
              )}

              {/* Skip Info */}
              {parentOption === 'skip' && (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600">
                    No parent account will be created or linked. You can add parent information later from the student's profile.
                  </p>
                </div>
              )}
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
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          {currentStep < STEPS.length ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              form="admission-form"
              disabled={isSubmitting}
              className="px-6 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Admitting...' : 'Complete Admission'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
