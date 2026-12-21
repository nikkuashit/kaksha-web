/**
 * SectionModal Component
 * Modal for creating/editing sections
 */

import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  academicsService,
  type Section,
  type SectionCreatePayload,
  type SectionUpdatePayload,
  type Grade,
  type AcademicYear,
} from '../../../services/api/academicsApi'

interface SectionModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (
    data: SectionCreatePayload | SectionUpdatePayload,
    isEdit: boolean
  ) => Promise<void>
  section?: Section | null
  grades: Grade[]
  academicYears: AcademicYear[]
  currentAcademicYear: AcademicYear | null
  preselectedGradeId?: string
}

export function SectionModal({
  isOpen,
  onClose,
  onSubmit,
  section,
  grades,
  academicYears,
  currentAcademicYear,
  preselectedGradeId,
}: SectionModalProps) {
  const isEdit = !!section

  const [formData, setFormData] = useState({
    grade: '',
    name: '',
    room_layout: '',
    class_teacher: '',
    academic_year: '',
    is_active: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fetch room layouts for dropdown
  const { data: roomLayouts } = useQuery({
    queryKey: ['room-layouts', { is_active: true }],
    queryFn: () => academicsService.getRoomLayouts({ is_active: true }),
    enabled: isOpen,
  })

  // Reset form when modal opens/closes or section changes
  useEffect(() => {
    if (isOpen) {
      if (section) {
        setFormData({
          grade: section.grade,
          name: section.name,
          room_layout: section.room_layout || '',
          class_teacher: section.class_teacher || '',
          academic_year: section.academic_year,
          is_active: section.is_active,
        })
      } else {
        setFormData({
          grade: preselectedGradeId || '',
          name: '',
          room_layout: '',
          class_teacher: '',
          academic_year: currentAcademicYear?.id || '',
          is_active: true,
        })
      }
      setErrors({})
    }
  }, [isOpen, section, currentAcademicYear, preselectedGradeId])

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
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.grade) {
      newErrors.grade = 'Grade is required'
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Section name is required'
    } else if (formData.name.trim().length > 10) {
      newErrors.name = 'Section name must be 10 characters or less'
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
      const payload: SectionCreatePayload | SectionUpdatePayload = {
        grade: formData.grade,
        name: formData.name.trim().toUpperCase(),
        room_layout: formData.room_layout || null,
        class_teacher: formData.class_teacher || undefined,
        academic_year: formData.academic_year,
        is_active: formData.is_active,
      }

      await onSubmit(payload, isEdit)
      toast.success(isEdit ? 'Section updated successfully' : 'Section created successfully')
      onClose()
    } catch (error: unknown) {
      console.error('Failed to save section:', error)
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Failed to save section. Please try again.'
      toast.error(errMsg)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  // Filter grades based on selected academic year
  const filteredGrades = grades.filter(
    (g) => !formData.academic_year || g.academic_year === formData.academic_year
  )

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
            {isEdit ? 'Edit Section' : 'Add New Section'}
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
                disabled={isEdit}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors disabled:bg-muted disabled:cursor-not-allowed ${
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

            {/* Grade */}
            <div>
              <label
                htmlFor="grade"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Grade <span className="text-destructive">*</span>
              </label>
              <select
                id="grade"
                name="grade"
                value={formData.grade}
                onChange={handleChange}
                disabled={isEdit || !formData.academic_year}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors disabled:bg-muted disabled:cursor-not-allowed ${
                  errors.grade ? 'border-destructive' : 'border-border'
                }`}
              >
                <option value="">Select grade</option>
                {filteredGrades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name} (Class {grade.number})
                  </option>
                ))}
              </select>
              {errors.grade && (
                <p className="mt-1 text-sm text-destructive">{errors.grade}</p>
              )}
              {!formData.academic_year && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Select academic year first to see available grades
                </p>
              )}
            </div>

            {/* Section Name */}
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Section Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                maxLength={10}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-foreground uppercase focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors ${
                  errors.name ? 'border-destructive' : 'border-border'
                }`}
                placeholder="e.g., A, B, C"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-destructive">{errors.name}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Usually a letter (A, B, C) or short identifier
              </p>
            </div>

            {/* Room Layout */}
            <div>
              <label
                htmlFor="room_layout"
                className="block text-sm font-medium text-foreground mb-1.5"
              >
                Room Layout
              </label>
              <select
                id="room_layout"
                name="room_layout"
                value={formData.room_layout}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-border rounded-lg text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              >
                <option value="">No layout assigned</option>
                {roomLayouts?.results?.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.name} ({layout.rows}×{layout.columns}, {layout.total_seats} seats)
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Assign a room layout for seating arrangement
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
                (Inactive sections won&apos;t appear in dropdowns)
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
              {isEdit ? 'Update Section' : 'Create Section'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
