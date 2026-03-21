/**
 * FeeDiscountModal Component
 * Modal for creating and editing fee discounts
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type {
  FeeDiscountListItem,
  FeeDiscountCreate,
  FeeCategory,
  DiscountType,
  DiscountCriteria,
} from '../../../types/fees.types'
import type { AcademicYear } from '../../../types/academics.types'

interface FeeDiscountModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: FeeDiscountCreate) => Promise<void>
  discount?: FeeDiscountListItem | null
  categories: FeeCategory[]
  academicYears: AcademicYear[]
  isLoading?: boolean
}

const DISCOUNT_TYPE_OPTIONS: { value: DiscountType; label: string }[] = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed', label: 'Fixed Amount' },
]

const CRITERIA_OPTIONS: { value: DiscountCriteria; label: string; description: string }[] = [
  { value: 'sibling', label: 'Sibling Discount', description: 'For students with siblings in the school' },
  { value: 'merit', label: 'Merit Scholarship', description: 'For academic excellence' },
  { value: 'staff_child', label: 'Staff Child', description: 'For children of school staff' },
  { value: 'scholarship', label: 'Financial Scholarship', description: 'Need-based financial aid' },
  { value: 'early_bird', label: 'Early Bird Discount', description: 'For early fee payment' },
  { value: 'custom', label: 'Custom', description: 'Other custom discount' },
]

export function FeeDiscountModal({
  isOpen,
  onClose,
  onSave,
  discount,
  categories,
  academicYears,
  isLoading = false,
}: FeeDiscountModalProps) {
  const [formData, setFormData] = useState<FeeDiscountCreate>({
    name: '',
    code: '',
    description: '',
    discount_type: 'percentage',
    value: 0,
    max_discount_amount: null,
    criteria: 'custom',
    applicable_category_ids: [],
    academic_year: null,
    valid_from: null,
    valid_until: null,
    is_combinable: true,
    is_active: true,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditMode = !!discount

  useEffect(() => {
    if (discount) {
      setFormData({
        name: discount.name,
        code: discount.code,
        description: discount.description || '',
        discount_type: discount.discount_type,
        value: discount.value,
        max_discount_amount: discount.max_discount_amount,
        criteria: discount.criteria,
        applicable_category_ids: [], // Will need to be populated from full discount data
        academic_year: discount.academic_year,
        valid_from: discount.valid_from,
        valid_until: discount.valid_until,
        is_combinable: discount.is_combinable,
        is_active: discount.is_active,
      })
    } else {
      setFormData({
        name: '',
        code: '',
        description: '',
        discount_type: 'percentage',
        value: 0,
        max_discount_amount: null,
        criteria: 'custom',
        applicable_category_ids: [],
        academic_year: null,
        valid_from: null,
        valid_until: null,
        is_combinable: true,
        is_active: true,
      })
    }
    setErrors({})
  }, [discount, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    }
    if (!formData.code.trim()) {
      newErrors.code = 'Code is required'
    }
    if (formData.value <= 0) {
      newErrors.value = 'Value must be greater than 0'
    }
    if (formData.discount_type === 'percentage' && formData.value > 100) {
      newErrors.value = 'Percentage cannot exceed 100'
    }
    if (formData.valid_from && formData.valid_until) {
      if (new Date(formData.valid_from) > new Date(formData.valid_until)) {
        newErrors.valid_until = 'End date must be after start date'
      }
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
      toast.success(isEditMode ? 'Discount updated successfully' : 'Discount created successfully')
      onClose()
    } catch (error) {
      console.error('Failed to save discount:', error)
      toast.error(isEditMode ? 'Failed to update discount' : 'Failed to create discount')
    } finally {
      setIsSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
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

  const handleCategoryToggle = (categoryId: string) => {
    setFormData((prev) => {
      const current = prev.applicable_category_ids || []
      const newIds = current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
      return { ...prev, applicable_category_ids: newIds }
    })
  }

  // Auto-generate code from name
  useEffect(() => {
    if (!isEditMode && formData.name && !discount) {
      const generatedCode = formData.name
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 20)
      setFormData((prev) => ({ ...prev, code: generatedCode }))
    }
  }, [formData.name, isEditMode, discount])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Discount' : 'Create Discount'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-4">
            {/* Name & Code */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Discount Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={isLoading}
                  placeholder="e.g., Sibling Discount 10%"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.name ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 mt-1">{errors.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleChange}
                  disabled={isLoading}
                  placeholder="e.g., SIBLING_10"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.code ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.code && (
                  <p className="text-sm text-red-500 mt-1">{errors.code}</p>
                )}
              </div>
            </div>

            {/* Criteria */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Discount Criteria <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CRITERIA_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                      formData.criteria === option.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="criteria"
                      value={option.value}
                      checked={formData.criteria === option.value}
                      onChange={handleChange}
                      disabled={isLoading}
                      className="mt-1"
                    />
                    <div>
                      <div className="font-medium text-sm">{option.label}</div>
                      <div className="text-xs text-muted-foreground">{option.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Type & Value */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Discount Type
                </label>
                <select
                  name="discount_type"
                  value={formData.discount_type}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {DISCOUNT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Value <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    name="value"
                    value={formData.value}
                    onChange={handleChange}
                    disabled={isLoading}
                    min="0"
                    max={formData.discount_type === 'percentage' ? 100 : undefined}
                    step="0.01"
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                      errors.value ? 'border-red-500' : 'border-border'
                    }`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    {formData.discount_type === 'percentage' ? '%' : '₹'}
                  </span>
                </div>
                {errors.value && (
                  <p className="text-sm text-red-500 mt-1">{errors.value}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Max Discount
                </label>
                <input
                  type="number"
                  name="max_discount_amount"
                  value={formData.max_discount_amount || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      max_discount_amount: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  disabled={isLoading}
                  min="0"
                  step="0.01"
                  placeholder="No limit"
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Academic Year (Optional)
              </label>
              <select
                name="academic_year"
                value={formData.academic_year || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    academic_year: e.target.value || null,
                  }))
                }
                disabled={isLoading}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Academic Years</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current && '(Current)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Validity Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Valid From (Optional)
                </label>
                <input
                  type="date"
                  name="valid_from"
                  value={formData.valid_from || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      valid_from: e.target.value || null,
                    }))
                  }
                  disabled={isLoading}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Valid Until (Optional)
                </label>
                <input
                  type="date"
                  name="valid_until"
                  value={formData.valid_until || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      valid_until: e.target.value || null,
                    }))
                  }
                  disabled={isLoading}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.valid_until ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.valid_until && (
                  <p className="text-sm text-red-500 mt-1">{errors.valid_until}</p>
                )}
              </div>
            </div>

            {/* Applicable Categories */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Applicable Categories
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <label
                    key={cat.id}
                    className={`flex items-center gap-2 px-3 py-2 border rounded-lg cursor-pointer transition-colors ${
                      formData.applicable_category_ids?.includes(cat.id)
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={formData.applicable_category_ids?.includes(cat.id) || false}
                      onChange={() => handleCategoryToggle(cat.id)}
                      disabled={isLoading}
                      className="w-4 h-4 rounded"
                    />
                    <span className="text-sm">{cat.name}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to apply to all categories
              </p>
            </div>

            {/* Options */}
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_combinable"
                  checked={formData.is_combinable}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm text-foreground">Combinable with other discounts</span>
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
                rows={2}
                placeholder="Additional details about this discount..."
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
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditMode ? 'Update Discount' : 'Create Discount'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
