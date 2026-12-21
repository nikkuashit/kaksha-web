/**
 * StudentAdmissionForm Component
 * Comprehensive student admission form with parent account linking
 * Refactored to use step components and extracted types
 */

import { useState, useEffect, useCallback, useContext, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, User, Users, GraduationCap, MapPin, ChevronRight, ChevronLeft, X, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  academicsService,
  type Section,
  type AcademicYear,
  type AdmissionPayload,
  type AdmissionResponse,
} from '../../../services/api/academicsApi'
import { FormStepWizard, type WizardStep } from './FormStepWizard'
import { admissionSchema, type AdmissionFormData, type ExistingParent } from './admissionTypes'
import { StudentInfoStep, AcademicsStep, AddressStep, ParentStep } from './steps'
import { getApiErrorMessage } from '../../../services/api/hrApi'
import { AuthContext } from '../../../contexts/AuthContext'
import { DuplicateStudentDialog } from './DuplicateStudentDialog'
import { StudentCategoryFields } from '../campus/StudentCategoryFields'
import { useStudentCategory } from '../campus/useStudentCategory'
import { duplicateConflictFrom, type DuplicateCandidate } from './duplicateConflict'
import { draftKey, loadDraft, saveDraft, clearDraft, type AdmissionDraft } from './admissionDraft'

interface StudentAdmissionFormProps {
  sections: Section[]
  academicYears: AcademicYear[]
  currentAcademicYear?: AcademicYear
  onSuccess: (response: AdmissionResponse) => void
  onCancel: () => void
}

const STEPS: WizardStep[] = [
  { id: 1, title: 'Student Info', icon: User, description: 'Personal details' },
  { id: 2, title: 'Academics', icon: GraduationCap, description: 'Section & academic year' },
  { id: 3, title: 'Address', icon: MapPin, description: 'Contact & address' },
  { id: 4, title: 'Parent/Guardian', icon: Users, description: 'Link or create parent' },
]

export function StudentAdmissionForm({
  sections,
  academicYears,
  currentAcademicYear,
  onSuccess,
  onCancel,
}: StudentAdmissionFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [duplicate, setDuplicate] = useState<{ candidates: DuplicateCandidate[]; data: AdmissionFormData } | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const category = useStudentCategory()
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
    reset,
    formState: { errors, isDirty },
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

  // ---- Draft persistence (per user; no credentials, no photo) ----
  const auth = useContext(AuthContext)
  const storageKey = draftKey(auth?.user?.pk)
  const [pendingDraft, setPendingDraft] = useState<AdmissionDraft | null>(() => loadDraft(storageKey))
  const submittedRef = useRef(false)

  const restoreDraft = () => {
    if (!pendingDraft) {return}
    reset(pendingDraft.values as AdmissionFormData, { keepDefaultValues: true })
    if (pendingDraft.selectedParent) {
      setSelectedParent(pendingDraft.selectedParent)
    }
    setCurrentStep(Math.min(Math.max(pendingDraft.step || 1, 1), STEPS.length))
    setPendingDraft(null)
  }

  const discardDraft = () => {
    clearDraft(storageKey)
    setPendingDraft(null)
  }

  // Autosave (debounced) once the user has decided about any existing draft
  const serialized = JSON.stringify(watchedValues)
  useEffect(() => {
    if (pendingDraft || submittedRef.current || !isDirty) {return}
    const t = setTimeout(() => {
      saveDraft(storageKey, {
        values: JSON.parse(serialized) as Record<string, unknown>,
        step: currentStep,
        selectedParent,
      })
    }, 500)
    return () => clearTimeout(t)
  }, [serialized, currentStep, selectedParent, pendingDraft, isDirty, storageKey])

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!isDirty) {return}
    const handler = (e: BeforeUnloadEvent) => {
      if (submittedRef.current) {return}
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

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
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        toast.error('Please select a JPEG or PNG image')
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB')
        return
      }
      setPhotoFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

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
        return await trigger(['current_section', 'academic_year'])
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

  const handleFormSubmit = async (data: AdmissionFormData, confirmNotDuplicate = false) => {
    setServerError(null)
    if (category.error) {
      setServerError('RTE reference number is required for RTE students.')
      setCurrentStep(2)
      return
    }
    setIsSubmitting(true)

    try {
      const payload: AdmissionPayload = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email || undefined,
        date_of_birth: data.date_of_birth || undefined,
        gender: data.gender as 'male' | 'female' | 'other' | undefined,
        blood_group: data.blood_group || undefined,
        current_section: data.current_section,
        academic_year: data.academic_year,
        phone: data.phone || undefined,
        address: data.address || undefined,
        city: data.city || undefined,
        state: data.state || undefined,
        pincode: data.pincode || undefined,
      }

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

      if (confirmNotDuplicate) {payload.confirm_not_duplicate = true}
      const response = await academicsService.admitStudent(payload)
      setDuplicate(null)

      // Upload photo if provided
      if (photoFile && response.id) {
        try {
          const academicYearId = data.academic_year || currentAcademicYear?.id
          if (academicYearId) {
            await academicsService.uploadStudentPhoto(
              response.id,
              photoFile,
              academicYearId
            )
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

      try {
        await category.save(response.id)
      } catch {
        toast.warning('Student admitted, but the admission category could not be saved. Set it from Edit.')
      }

      submittedRef.current = true
      clearDraft(storageKey)
      onSuccess(response)
    } catch (error: unknown) {
      const conflict = duplicateConflictFrom(error)
      if (conflict) {
        setDuplicate({ candidates: conflict.candidates, data })
        return
      }
      // Show the server's validation message when it sent one; never a raw network/JS error
      const hasServerMessage = !!(error as { response?: { data?: unknown } })?.response?.data
      setServerError(
        hasServerMessage
          ? getApiErrorMessage(error, 'Failed to admit student. Please try again.')
          : 'We could not complete the admission. Please check your connection and try again. Your details are saved as a draft.',
      )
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
            type="button"
            onClick={onCancel}
            aria-label="Close admission form"
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Stepper */}
      <FormStepWizard steps={STEPS} currentStep={currentStep} accentColor="green" />

      {/* Content */}
      <div className="px-6 py-6 max-h-[calc(100dvh-380px)] overflow-y-auto">
        {serverError && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{serverError}</p>
          </div>
        )}

        {pendingDraft && (
          <div role="status" className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <p className="text-sm text-blue-900">You have an unfinished admission. Continue?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={restoreDraft}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={discardDraft}
                className="px-4 py-2 text-sm font-medium text-foreground border border-border hover:bg-muted rounded-lg"
              >
                Start new
              </button>
            </div>
          </div>
        )}

        <p className="mb-4 text-xs text-muted-foreground">
          Fields marked <span className="text-destructive">*</span> are required.
        </p>

        {duplicate && (
          <DuplicateStudentDialog
            candidates={duplicate.candidates}
            isSubmitting={isSubmitting}
            onDifferentStudent={() => handleFormSubmit(duplicate.data, true)}
            onCancel={() => setDuplicate(null)}
          />
        )}

        <form id="admission-form" onSubmit={handleSubmit((d) => handleFormSubmit(d))}>
          {currentStep === 1 && (
            <StudentInfoStep
              register={register}
              errors={errors}
              photoFile={photoFile}
              photoPreview={photoPreview}
              onPhotoChange={handlePhotoChange}
              onRemovePhoto={removePhoto}
            />
          )}

          {currentStep === 2 && (
            <AcademicsStep
              control={control}
              errors={errors}
              sections={sections}
              academicYears={academicYears}
            />
          )}

          {currentStep === 2 && (
            <StudentCategoryFields value={category.value} onChange={category.setValue} />
          )}

          {currentStep === 3 && (
            <AddressStep register={register} errors={errors} />
          )}

          {currentStep === 4 && (
            <ParentStep
              register={register}
              errors={errors}
              parentOption={parentOption}
              parentSearchQuery={parentSearchQuery}
              setParentSearchQuery={setParentSearchQuery}
              parentSearchResults={parentSearchResults}
              isSearchingParents={isSearchingParents}
              selectedParent={selectedParent}
              onSelectParent={selectExistingParent}
              onClearSelectedParent={clearSelectedParent}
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
