/**
 * GradeTypeModal Component
 * Modal for creating/editing grade types
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  type GradeType,
  type GradeTypeCreatePayload,
  type GradeTypeUpdatePayload,
  type GradeCategory,
} from '../../../services/api/academicsApi'

// Category options for dropdown
const CATEGORY_OPTIONS: Array<{ value: GradeCategory; label: string }> = [
  { value: 'pre_primary', label: 'Pre-Primary' },
  { value: 'primary', label: 'Primary (1-5)' },
  { value: 'middle', label: 'Middle School (6-8)' },
  { value: 'secondary', label: 'Secondary (9-10)' },
  { value: 'senior_secondary', label: 'Senior Secondary (11-12)' },
]

interface GradeTypeModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (
    data: GradeTypeCreatePayload | GradeTypeUpdatePayload,
    isEdit: boolean
  ) => Promise<void>
  gradeType?: GradeType | null
}

export function GradeTypeModal({
  isOpen,
  onClose,
  onSubmit,
  gradeType,
}: GradeTypeModalProps) {
  const isEdit = !!gradeType

  const [formData, setFormData] = useState({
    number: '',
    name: '',
    short_name: '',
    category: 'primary' as GradeCategory,
    display_order: '',
    description: '',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Reset form when modal opens/closes or gradeType changes
  useEffect(() => {
    if (isOpen) {
      if (gradeType) {
        setFormData({
          number: gradeType.number.toString(),
          name: gradeType.name,
          short_name: gradeType.short_name || '',
          category: gradeType.category,
          display_order: gradeType.display_order?.toString() || '',
          description: gradeType.description || '',
          is_active: gradeType.is_active,
        })
      } else {
        setFormData({
          number: '',
          name: '',
          short_name: '',
          category: 'primary',
          display_order: '',
          description: '',
          is_active: true,
        })
      }
      setErrors({})
    }
  }, [isOpen, gradeType])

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

    // Auto-generate short_name and display_order for new entries
    if (name === 'number' && value && !isEdit) {
      const num = parseInt(value, 10)
      if (!isNaN(num)) {
        // Auto-generate short_name based on number
        let shortName = ''
        let suggestedCategory: GradeCategory = 'primary'

        if (num < 0) {
          // Pre-primary grades
          if (num === -3) shortName = 'Nur'
          else if (num === -2) shortName = 'Pre-KG'
          else if (num === -1) shortName = 'KG'
          else shortName = `PP${Math.abs(num)}`
          suggestedCategory = 'pre_primary'
        } else if (num >= 1 && num <= 5) {
          shortName = num.toString()
          suggestedCategory = 'primary'
        } else if (num >= 6 && num <= 8) {
          shortName = num.toString()
          suggestedCategory = 'middle'
        } else if (num >= 9 && num <= 10) {
          shortName = num.toString()
          suggestedCategory = 'secondary'
        } else if (num >= 11 && num <= 12) {
          shortName = num.toString()
          suggestedCategory = 'senior_secondary'
        } else {
          shortName = num.toString()
        }

        setFormData((prev) => ({
          ...prev,
          short_name: prev.short_name || shortName,
          display_order: prev.display_order || (num + 10).toString(), // Offset for sorting
          category: suggestedCategory,
        }))
      }
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.number) {
      newErrors.number = 'Grade number is required'
    } else {
      const num = parseInt(formData.number, 10)
      if (isNaN(num) || num < -10 || num > 15) {
        newErrors.number = 'Grade number must be between -10 and 15'
      }
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Grade name is required'
    }

    if (!formData.category) {
      newErrors.category = 'Category is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) return

    setIsSubmitting(true)
    try {
      const payload: GradeTypeCreatePayload | GradeTypeUpdatePayload = {
        number: parseInt(formData.number, 10),
        name: formData.name.trim(),
        short_name: formData.short_name.trim() || undefined,
        category: formData.category,
        display_order: formData.display_order
          ? parseInt(formData.display_order, 10)
          : parseInt(formData.number, 10) + 10,
        description: formData.description.trim() || undefined,
        is_active: formData.is_active,
      }

      await onSubmit(payload, isEdit)
      toast.success(isEdit ? 'Grade type updated successfully' : 'Grade type created successfully')
      onClose()
    } catch (error: unknown) {
      console.error('Failed to save grade type:', error)
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Failed to save grade type. Please try again.'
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
            {isEdit ? 'Edit Grade Type' : 'Add New Grade Type'}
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
            {/* Grade Number */}
            <div>
              <label
                htmlFor="number"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Grade Number <span className="text-destructive">*</span>
              </label>
              <input
                type="number"
                id="number"
                name="number"
                value={formData.number}
                onChange={handleChange}
                min={-10}
                max={15}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                  errors.number ? 'border-destructive' : 'border-border'
                }`}
                placeholder="e.g., -1 for KG, 5 for Class 5"
              />
              {errors.number && (
                <p className="mt-1 text-sm text-destructive">{errors.number}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Use negative numbers for pre-primary (e.g., -3=Nursery, -2=Pre-KG, -1=KG)
              </p>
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
                placeholder="e.g., Nursery, Pre-KG, Class 5"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            {/* Short Name */}
            <div>
              <label
                htmlFor="short_name"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Short Name
              </label>
              <input
                type="text"
                id="short_name"
                name="short_name"
                value={formData.short_name}
                onChange={handleChange}
                maxLength={20}
                className="w-full px-3.5 py-2.5 border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="e.g., Nur, LKG, 5"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Short abbreviation for compact displays (max 20 chars)
              </p>
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Category <span className="text-destructive">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                  errors.category ? 'border-destructive' : 'border-border'
                }`}
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-sm text-destructive">{errors.category}</p>
              )}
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
                placeholder="e.g., 1"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Order in which grades are displayed (lower numbers appear first)
              </p>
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
                placeholder="Optional description for this grade type"
              />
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
                (Inactive grade types won&apos;t appear in grade dropdown options)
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
              {isEdit ? 'Update Grade Type' : 'Create Grade Type'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
