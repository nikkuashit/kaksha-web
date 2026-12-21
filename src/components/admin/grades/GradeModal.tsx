/**
 * GradeModal Component
 * Modal for creating/editing grades
 */

import { useState, useEffect, useMemo } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  type Grade,
  type GradeCreatePayload,
  type GradeUpdatePayload,
  type AcademicYear,
  type GradeType,
  academicsService,
} from '../../../services/api/academicsApi'

// Category labels for grouping in dropdown
const CATEGORY_LABELS: Record<string, string> = {
  pre_primary: 'Pre-Primary',
  primary: 'Primary (1-5)',
  middle: 'Middle School (6-8)',
  secondary: 'Secondary (9-10)',
  senior_secondary: 'Senior Secondary (11-12)',
}

interface GradeModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (
    data: GradeCreatePayload | GradeUpdatePayload,
    isEdit: boolean
  ) => Promise<void>
  grade?: Grade | null
  academicYears: AcademicYear[]
  currentAcademicYear: AcademicYear | null
}

export function GradeModal({
  isOpen,
  onClose,
  onSubmit,
  grade,
  academicYears,
  currentAcademicYear,
}: GradeModalProps) {
  const isEdit = !!grade

  const [formData, setFormData] = useState({
    number: '',
    name: '',
    description: '',
    academic_year: '',
    display_order: '',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Grade types from API
  const [gradeTypes, setGradeTypes] = useState<GradeType[]>([])
  const [isLoadingGradeTypes, setIsLoadingGradeTypes] = useState(false)

  // Fetch grade types when modal opens
  useEffect(() => {
    if (isOpen && gradeTypes.length === 0) {
      setIsLoadingGradeTypes(true)
      academicsService.getGradeTypes({ is_active: true, ordering: 'display_order' })
        .then((response) => {
          setGradeTypes(response.results || [])
        })
        .catch((err) => {
          console.error('Failed to fetch grade types:', err)
          toast.error('Failed to load grade types')
        })
        .finally(() => {
          setIsLoadingGradeTypes(false)
        })
    }
  }, [isOpen, gradeTypes.length])

  // Group grade types by category for dropdown
  const gradeTypesByCategory = useMemo(() => {
    const grouped: Record<string, GradeType[]> = {}
    for (const gt of gradeTypes) {
      if (!grouped[gt.category]) {
        grouped[gt.category] = []
      }
      grouped[gt.category].push(gt)
    }
    return grouped
  }, [gradeTypes])

  // Helper to get grade type by number
  const getGradeTypeByNumber = (num: number): GradeType | undefined => {
    return gradeTypes.find((gt) => gt.number === num)
  }

  // Reset form when modal opens/closes or grade changes
  useEffect(() => {
    if (isOpen) {
      if (grade) {
        setFormData({
          number: grade.number.toString(),
          name: grade.name,
          description: grade.description || '',
          academic_year: grade.academic_year,
          display_order: grade.display_order?.toString() || '',
          is_active: grade.is_active,
        })
      } else {
        setFormData({
          number: '',
          name: '',
          description: '',
          academic_year: currentAcademicYear?.id.toString() || '',
          display_order: '',
          is_active: true,
        })
      }
      setErrors({})
    }
  }, [isOpen, grade, currentAcademicYear])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))

    // Clear error when field is edited
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }

    // Auto-generate name and display_order based on selected grade type
    if (name === 'number' && value && !isEdit) {
      const num = parseInt(value, 10)
      if (!isNaN(num)) {
        const gradeType = getGradeTypeByNumber(num)
        if (gradeType) {
          setFormData((prev) => ({
            ...prev,
            name: gradeType.name,
            display_order: gradeType.display_order.toString(),
          }))
        }
      }
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.number) {
      newErrors.number = 'Grade is required'
    } else {
      const num = parseInt(formData.number, 10)
      const isValidGrade = gradeTypes.some((gt) => gt.number === num)
      if (isNaN(num) || !isValidGrade) {
        newErrors.number = 'Please select a valid grade'
      }
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Grade name is required'
    }

    if (!formData.academic_year) {
      newErrors.academic_year = 'Academic year is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) return

    setIsSubmitting(true)
    try {
      const payload: GradeCreatePayload | GradeUpdatePayload = {
        number: parseInt(formData.number, 10),
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        academic_year: formData.academic_year,
        display_order: formData.display_order
          ? parseInt(formData.display_order, 10)
          : parseInt(formData.number, 10),
        is_active: formData.is_active,
      }

      await onSubmit(payload, isEdit)
      toast.success(isEdit ? 'Grade updated successfully' : 'Grade created successfully')
      onClose()
    } catch (error: unknown) {
      console.error('Failed to save grade:', error)
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Failed to save grade. Please try again.'
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">
            {isEdit ? 'Edit Grade' : 'Add New Grade'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90dvh-140px)]">
          <div className="space-y-5">
            {/* Grade Selection */}
            <div>
              <label
                htmlFor="number"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Grade <span className="text-destructive">*</span>
              </label>
              <select
                id="number"
                name="number"
                value={formData.number}
                onChange={handleChange}
                disabled={isLoadingGradeTypes}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  errors.number ? 'border-destructive' : 'border-border'
                }`}
              >
                <option value="">
                  {isLoadingGradeTypes ? 'Loading grades...' : 'Select a grade'}
                </option>
                {Object.entries(gradeTypesByCategory).map(([category, types]) => (
                  <optgroup key={category} label={CATEGORY_LABELS[category] || category}>
                    {types.map((gradeType) => (
                      <option key={gradeType.id} value={gradeType.number}>
                        {gradeType.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {errors.number && (
                <p className="mt-1 text-sm text-destructive">{errors.number}</p>
              )}
              {gradeTypes.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Select a grade from the available options
                </p>
              )}
            </div>

            {/* Grade Name */}
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Grade Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                  errors.name ? 'border-destructive' : 'border-border'
                }`}
                placeholder="e.g., Class 5"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Academic Year */}
            <div>
              <label
                htmlFor="academic_year"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Academic Year <span className="text-destructive">*</span>
              </label>
              <select
                id="academic_year"
                name="academic_year"
                value={formData.academic_year}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                  errors.academic_year ? 'border-destructive' : 'border-border'
                }`}
              >
                <option value="">Select academic year</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current ? '(Current)' : ''}
                  </option>
                ))}
              </select>
              {errors.academic_year && (
                <p className="mt-1 text-sm text-destructive">{errors.academic_year}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                className="w-full px-3.5 py-2.5 border border-border rounded-lg text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Optional description for this grade"
              />
            </div>

            {/* Display Order */}
            <div>
              <label
                htmlFor="display_order"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Display Order
              </label>
              <input
                type="number"
                id="display_order"
                name="display_order"
                value={formData.display_order}
                onChange={handleChange}
                min={0}
                className="w-full px-3.5 py-2.5 border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="e.g., 5"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Order in which grades are displayed (defaults to grade number)
              </p>
            </div>

            {/* Active Status */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="is_active"
                name="is_active"
                checked={formData.is_active}
                onChange={handleChange}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-foreground">
                Active
              </label>
              <span className="text-xs text-muted-foreground">
                (Inactive grades won&apos;t be shown in selection dropdowns)
              </span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? 'Update Grade' : 'Create Grade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
