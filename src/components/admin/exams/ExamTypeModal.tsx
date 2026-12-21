/**
 * ExamTypeModal Component
 * Modal for creating and editing exam types
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { ExamType, ExamTypeCreate } from '../../../types/exams.types'

interface ExamTypeModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: ExamTypeCreate) => Promise<void>
  examType?: ExamType | null
  isLoading?: boolean
}

export function ExamTypeModal({
  isOpen,
  onClose,
  onSave,
  examType,
  isLoading = false,
}: ExamTypeModalProps) {
  const [formData, setFormData] = useState<ExamTypeCreate>({
    name: '',
    code: '',
    description: '',
    default_max_marks: 100,
    weightage: 1,
    display_order: 0,
    is_active: true,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditMode = !!examType

  useEffect(() => {
    if (examType) {
      setFormData({
        name: examType.name,
        code: examType.code,
        description: examType.description || '',
        default_max_marks: examType.default_max_marks,
        weightage: examType.weightage,
        display_order: examType.display_order,
        is_active: examType.is_active,
      })
    } else {
      setFormData({
        name: '',
        code: '',
        description: '',
        default_max_marks: 100,
        weightage: 1,
        display_order: 0,
        is_active: true,
      })
    }
    setErrors({})
  }, [examType, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    }
    if (!formData.code.trim()) {
      newErrors.code = 'Code is required'
    } else if (!/^[A-Za-z0-9_-]+$/.test(formData.code)) {
      newErrors.code = 'Code must contain only letters, numbers, hyphens, and underscores'
    }
    if (formData.default_max_marks <= 0) {
      newErrors.default_max_marks = 'Max marks must be greater than 0'
    }
    if (formData.weightage !== undefined && formData.weightage < 0) {
      newErrors.weightage = 'Weightage cannot be negative'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSaving(true)
    try {
      await onSave(formData)
      onClose()
    } catch {
      // Error is handled by parent
    } finally {
      setIsSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : type === 'number'
            ? value === ''
              ? 0
              : parseFloat(value)
            : value,
    }))

    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  // Auto-generate code from name
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value
    setFormData((prev) => ({
      ...prev,
      name,
      // Only auto-generate code if it's a new exam type and code is empty
      code: !isEditMode && !prev.code ? generateCode(name) : prev.code,
    }))

    if (errors.name) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors.name
        return newErrors
      })
    }
  }

  const generateCode = (name: string): string => {
    // Generate code from name: "Unit Test 1" -> "UT1"
    const words = name.trim().split(/\s+/)
    if (words.length === 1) {
      return words[0].substring(0, 4).toUpperCase()
    }
    return words
      .map((word) => {
        // If word is a number, keep it as is
        if (/^\d+$/.test(word)) return word
        // Otherwise, take first letter
        return word[0]?.toUpperCase() || ''
      })
      .join('')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Exam Type' : 'Create Exam Type'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted transition-colors"
            disabled={isSaving}
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Name */}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-foreground mb-1"
            >
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleNameChange}
              placeholder="e.g., Unit Test 1, Half Yearly"
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                errors.name ? 'border-red-500' : 'border-border'
              }`}
              disabled={isSaving}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Code */}
          <div>
            <label
              htmlFor="code"
              className="block text-sm font-medium text-foreground mb-1"
            >
              Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="e.g., UT1, HY"
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                errors.code ? 'border-red-500' : 'border-border'
              }`}
              disabled={isSaving}
            />
            {errors.code && (
              <p className="mt-1 text-xs text-red-500">{errors.code}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Unique identifier. Use uppercase letters and numbers.
            </p>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-foreground mb-1"
            >
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Optional description..."
              rows={2}
              className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              disabled={isSaving}
            />
          </div>

          {/* Max Marks & Weightage */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="default_max_marks"
                className="block text-sm font-medium text-foreground mb-1"
              >
                Default Max Marks <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="default_max_marks"
                name="default_max_marks"
                value={formData.default_max_marks}
                onChange={handleChange}
                min="1"
                step="0.01"
                className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  errors.default_max_marks ? 'border-red-500' : 'border-border'
                }`}
                disabled={isSaving}
              />
              {errors.default_max_marks && (
                <p className="mt-1 text-xs text-red-500">{errors.default_max_marks}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="weightage"
                className="block text-sm font-medium text-foreground mb-1"
              >
                Weightage
              </label>
              <input
                type="number"
                id="weightage"
                name="weightage"
                value={formData.weightage}
                onChange={handleChange}
                min="0"
                step="0.01"
                className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  errors.weightage ? 'border-red-500' : 'border-border'
                }`}
                disabled={isSaving}
              />
              {errors.weightage && (
                <p className="mt-1 text-xs text-red-500">{errors.weightage}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                For grade calculation
              </p>
            </div>
          </div>

          {/* Display Order */}
          <div>
            <label
              htmlFor="display_order"
              className="block text-sm font-medium text-foreground mb-1"
            >
              Display Order
            </label>
            <input
              type="number"
              id="display_order"
              name="display_order"
              value={formData.display_order}
              onChange={handleChange}
              min="0"
              className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              disabled={isSaving}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Lower numbers appear first
            </p>
          </div>

          {/* Is Active */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary/50"
              disabled={isSaving}
            />
            <label htmlFor="is_active" className="text-sm text-foreground">
              Active
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditMode ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
