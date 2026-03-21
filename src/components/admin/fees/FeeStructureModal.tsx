/**
 * FeeStructureModal Component
 * Modal for creating and editing fee structures
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { FeeStructureListItem, FeeStructureCreate, FeeFrequency, LateFeeType } from '../../../types/fees.types'
import type { FeeCategory } from '../../../types/fees.types'
import type { Grade, AcademicYear } from '../../../types/academics.types'

interface FeeStructureModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: FeeStructureCreate) => Promise<void>
  structure?: FeeStructureListItem | null
  categories: FeeCategory[]
  grades: Grade[]
  academicYears: AcademicYear[]
  isLoading?: boolean
}

const FREQUENCY_OPTIONS: { value: FeeFrequency; label: string }[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half Yearly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'one_time', label: 'One Time' },
]

const LATE_FEE_TYPE_OPTIONS: { value: LateFeeType; label: string }[] = [
  { value: 'none', label: 'No Late Fee' },
  { value: 'fixed', label: 'Fixed Amount' },
  { value: 'percentage', label: 'Percentage of Amount' },
  { value: 'daily_fixed', label: 'Fixed Amount Per Day' },
  { value: 'daily_percentage', label: 'Percentage Per Day' },
]

export function FeeStructureModal({
  isOpen,
  onClose,
  onSave,
  structure,
  categories,
  grades,
  academicYears,
  isLoading = false,
}: FeeStructureModalProps) {
  const [formData, setFormData] = useState<FeeStructureCreate>({
    name: '',
    description: '',
    academic_year: '',
    grade: null,
    category: '',
    amount: 0,
    frequency: 'monthly',
    due_day_of_month: 10,
    late_fee_type: 'none',
    late_fee_value: 0,
    grace_period_days: 5,
    is_refundable: false,
    is_active: true,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditMode = !!structure

  useEffect(() => {
    if (structure) {
      setFormData({
        name: structure.name,
        description: '',
        academic_year: structure.academic_year,
        grade: structure.grade,
        category: structure.category,
        amount: structure.amount,
        frequency: structure.frequency,
        due_day_of_month: structure.due_day_of_month,
        late_fee_type: structure.late_fee_type,
        late_fee_value: structure.late_fee_value,
        grace_period_days: structure.grace_period_days,
        is_refundable: structure.is_refundable,
        is_active: structure.is_active,
      })
    } else {
      const currentYear = academicYears.find((y) => y.is_current)
      setFormData({
        name: '',
        description: '',
        academic_year: currentYear?.id?.toString() || '',
        grade: null,
        category: '',
        amount: 0,
        frequency: 'monthly',
        due_day_of_month: 10,
        late_fee_type: 'none',
        late_fee_value: 0,
        grace_period_days: 5,
        is_refundable: false,
        is_active: true,
      })
    }
    setErrors({})
  }, [structure, academicYears, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required'
    }
    if (!formData.academic_year) {
      newErrors.academic_year = 'Academic year is required'
    }
    if (!formData.category) {
      newErrors.category = 'Category is required'
    }
    if (formData.amount <= 0) {
      newErrors.amount = 'Amount must be greater than 0'
    }
    const dueDayOfMonth = formData.due_day_of_month ?? 10
    if (dueDayOfMonth < 1 || dueDayOfMonth > 28) {
      newErrors.due_day_of_month = 'Due day must be between 1 and 28'
    }
    const lateFeeValue = formData.late_fee_value ?? 0
    if (formData.late_fee_type !== 'none' && lateFeeValue <= 0) {
      newErrors.late_fee_value = 'Late fee value must be greater than 0'
    }
    if (
      (formData.late_fee_type === 'percentage' || formData.late_fee_type === 'daily_percentage') &&
      lateFeeValue > 100
    ) {
      newErrors.late_fee_value = 'Percentage cannot exceed 100'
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
      toast.success(isEditMode ? 'Fee structure updated successfully' : 'Fee structure created successfully')
      onClose()
    } catch (error) {
      console.error('Failed to save fee structure:', error)
      toast.error(isEditMode ? 'Failed to update fee structure' : 'Failed to create fee structure')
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

  // Auto-generate name when category and grade are selected
  useEffect(() => {
    if (!isEditMode && formData.category && formData.academic_year) {
      const category = categories.find((c) => c.id === formData.category)
      const grade = grades.find((g) => g.id === formData.grade)
      const academicYear = academicYears.find((y) => String(y.id) === formData.academic_year)

      if (category && academicYear) {
        const gradeName = grade ? ` - ${grade.name}` : ' - All Grades'
        const generatedName = `${category.name}${gradeName} - ${academicYear.name}`
        setFormData((prev) => ({ ...prev, name: generatedName }))
      }
    }
  }, [formData.category, formData.grade, formData.academic_year, isEditMode, categories, grades, academicYears])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Fee Structure' : 'Create Fee Structure'}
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
            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Fee Category <span className="text-red-500">*</span>
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.category ? 'border-red-500' : 'border-border'
                }`}
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-sm text-red-500 mt-1">{errors.category}</p>
              )}
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <select
                name="academic_year"
                value={formData.academic_year}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.academic_year ? 'border-red-500' : 'border-border'
                }`}
              >
                <option value="">Select academic year</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current && '(Current)'}
                  </option>
                ))}
              </select>
              {errors.academic_year && (
                <p className="text-sm text-red-500 mt-1">{errors.academic_year}</p>
              )}
            </div>

            {/* Grade */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Grade (Optional)
              </label>
              <select
                name="grade"
                value={formData.grade || ''}
                onChange={(e) => setFormData((prev) => ({
                  ...prev,
                  grade: e.target.value || null
                }))}
                disabled={isLoading}
                className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Grades</option>
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to apply to all grades
              </p>
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Fee Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="e.g., Tuition Fee - Class 10 - 2024-25"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.name ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.name && (
                <p className="text-sm text-red-500 mt-1">{errors.name}</p>
              )}
            </div>

            {/* Amount & Frequency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Amount <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="0"
                  step="0.01"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.amount ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.amount && (
                  <p className="text-sm text-red-500 mt-1">{errors.amount}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Frequency <span className="text-red-500">*</span>
                </label>
                <select
                  name="frequency"
                  value={formData.frequency}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Due Day */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Due Day of Month <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="due_day_of_month"
                value={formData.due_day_of_month}
                onChange={handleChange}
                disabled={isLoading}
                min="1"
                max="28"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.due_day_of_month ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.due_day_of_month && (
                <p className="text-sm text-red-500 mt-1">{errors.due_day_of_month}</p>
              )}
            </div>

            {/* Late Fee Settings */}
            <div className="p-4 bg-muted/30 rounded-lg space-y-4">
              <h4 className="font-medium text-foreground">Late Fee Settings</h4>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">
                    Late Fee Type
                  </label>
                  <select
                    name="late_fee_type"
                    value={formData.late_fee_type}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    {LATE_FEE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {formData.late_fee_type !== 'none' && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">
                      Late Fee Value <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="late_fee_value"
                      value={formData.late_fee_value}
                      onChange={handleChange}
                      disabled={isLoading}
                      min="0"
                      step="0.01"
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                        errors.late_fee_value ? 'border-red-500' : 'border-border'
                      }`}
                    />
                    {errors.late_fee_value && (
                      <p className="text-sm text-red-500 mt-1">{errors.late_fee_value}</p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Grace Period (Days)
                </label>
                <input
                  type="number"
                  name="grace_period_days"
                  value={formData.grace_period_days}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="0"
                  className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_refundable"
                  checked={formData.is_refundable}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-border"
                />
                <span className="text-sm text-foreground">Refundable</span>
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
                placeholder="Additional details about this fee..."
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
              {isEditMode ? 'Update Structure' : 'Create Structure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
