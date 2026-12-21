/**
 * FeeCategoryModal Component
 * Modal for creating and editing fee categories
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { FeeCategory, FeeCategoryCreate } from '../../../types/fees.types'

interface FeeCategoryModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: FeeCategoryCreate) => Promise<void>
  category?: FeeCategory | null
  isLoading?: boolean
}

export function FeeCategoryModal({
  isOpen,
  onClose,
  onSave,
  category,
  isLoading = false,
}: FeeCategoryModalProps) {
  const [formData, setFormData] = useState<FeeCategoryCreate>({
    name: '',
    code: '',
    description: '',
    display_order: 0,
    is_mandatory: false,
    is_active: true,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditMode = !!category

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        code: category.code,
        description: category.description || '',
        display_order: category.display_order,
        is_mandatory: category.is_mandatory,
        is_active: category.is_active,
      })
    } else {
      setFormData({
        name: '',
        code: '',
        description: '',
        display_order: 0,
        is_mandatory: false,
        is_active: true,
      })
    }
    setErrors({})
  }, [category, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    }
    if (!formData.code.trim()) {
      newErrors.code = 'Code is required'
    } else if (!/^[A-Z0-9_]+$/i.test(formData.code)) {
      newErrors.code = 'Code can only contain letters, numbers, and underscores'
    }
    if (formData.display_order !== undefined && formData.display_order < 0) {
      newErrors.display_order = 'Display order must be non-negative'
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
      toast.success(isEditMode ? 'Category updated successfully' : 'Category created successfully')
      onClose()
    } catch (error) {
      console.error('Failed to save category:', error)
      toast.error(isEditMode ? 'Failed to update category' : 'Failed to create category')
    } finally {
      setIsSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  // Auto-generate code from name
  useEffect(() => {
    if (!isEditMode && formData.name && !category) {
      const generatedCode = formData.name
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 20)
      setFormData((prev) => ({ ...prev, code: generatedCode }))
    }
  }, [formData.name, isEditMode, category])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Fee Category' : 'Create Fee Category'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90dvh-140px)]">
          <div className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="e.g., Tuition Fee"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.name ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.name && (
                <p className="text-sm text-red-500 mt-1">{errors.name}</p>
              )}
            </div>

            {/* Code */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Category Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="e.g., TUITION_FEE"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.code ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.code && (
                <p className="text-sm text-red-500 mt-1">{errors.code}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Unique identifier for this category
              </p>
            </div>

            {/* Display Order */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Display Order
              </label>
              <input
                type="number"
                name="display_order"
                value={formData.display_order}
                onChange={handleChange}
                disabled={isLoading}
                min="0"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.display_order ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.display_order && (
                <p className="text-sm text-red-500 mt-1">{errors.display_order}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Lower numbers appear first
              </p>
            </div>

            {/* Options */}
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_mandatory"
                  checked={formData.is_mandatory}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm text-foreground">Mandatory Fee</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm text-foreground">Active</span>
              </label>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Description (Optional)
              </label>
              <textarea
                name="description"
                value={formData.description || ''}
                onChange={handleChange}
                disabled={isLoading}
                rows={3}
                placeholder="Describe this fee category..."
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditMode ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
