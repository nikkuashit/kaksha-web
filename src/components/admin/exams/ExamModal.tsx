/**
 * ExamModal Component
 * Modal for creating and editing exams
 */

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { ExamListItem, ExamCreate } from '../../../types/exams.types'
import type { Section, Subject, AcademicYear } from '../../../types/academics.types'
import type { ExamType } from '../../../types/exams.types'

interface ExamModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (data: ExamCreate) => Promise<void>
  exam?: ExamListItem | null
  examTypes: ExamType[]
  sections: Section[]
  subjects: Subject[]
  academicYears: AcademicYear[]
  isLoading?: boolean
}

export function ExamModal({
  isOpen,
  onClose,
  onSave,
  exam,
  examTypes,
  sections,
  subjects,
  academicYears,
  isLoading = false,
}: ExamModalProps) {
  const [formData, setFormData] = useState<ExamCreate>({
    name: '',
    exam_type: '',
    academic_year: '',
    class_assigned: '',
    subject: '',
    max_marks: 100,
    passing_marks: 35,
    exam_date: new Date().toISOString().split('T')[0],
  })
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditMode = !!exam

  useEffect(() => {
    if (exam) {
      setFormData({
        name: exam.name,
        exam_type: exam.exam_type,
        academic_year: exam.academic_year,
        class_assigned: exam.class_assigned,
        subject: exam.subject,
        max_marks: exam.max_marks,
        passing_marks: exam.passing_marks,
        exam_date: exam.exam_date,
      })
    } else {
      // Get current academic year
      const currentYear = academicYears.find((y) => y.is_current)
      setFormData({
        name: '',
        exam_type: '',
        academic_year: currentYear?.id?.toString() || '',
        class_assigned: '',
        subject: '',
        max_marks: 100,
        passing_marks: 35,
        exam_date: new Date().toISOString().split('T')[0],
      })
    }
    setErrors({})
  }, [exam, academicYears, isOpen])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Exam name is required'
    }
    if (!formData.exam_type) {
      newErrors.exam_type = 'Exam type is required'
    }
    if (!formData.academic_year) {
      newErrors.academic_year = 'Academic year is required'
    }
    if (!formData.class_assigned) {
      newErrors.class_assigned = 'Class is required'
    }
    if (!formData.subject) {
      newErrors.subject = 'Subject is required'
    }
    if (formData.max_marks <= 0) {
      newErrors.max_marks = 'Max marks must be greater than 0'
    }
    if (formData.passing_marks < 0) {
      newErrors.passing_marks = 'Passing marks cannot be negative'
    }
    if (formData.passing_marks > formData.max_marks) {
      newErrors.passing_marks = 'Passing marks cannot exceed max marks'
    }
    if (!formData.exam_date) {
      newErrors.exam_date = 'Exam date is required'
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
      toast.success(isEditMode ? 'Exam updated successfully' : 'Exam created successfully')
      onClose()
    } catch (error) {
      console.error('Failed to save exam:', error)
      toast.error(isEditMode ? 'Failed to update exam' : 'Failed to create exam')
    } finally {
      setIsSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }))
    // Clear error when field is modified
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  // Auto-generate name when exam type and class are selected
  useEffect(() => {
    if (!isEditMode && formData.exam_type && formData.class_assigned && formData.subject) {
      const examType = examTypes.find((t) => t.id === formData.exam_type)
      const section = sections.find((s) => s.id === formData.class_assigned)
      const subject = subjects.find((s) => s.id === formData.subject)

      if (examType && section && subject) {
        const generatedName = `${examType.name} - ${section.name} - ${subject.name}`
        setFormData((prev) => ({ ...prev, name: generatedName }))
      }
    }
  }, [formData.exam_type, formData.class_assigned, formData.subject, isEditMode, examTypes, sections, subjects])

  // Set default max marks based on exam type
  useEffect(() => {
    if (!isEditMode && formData.exam_type) {
      const examType = examTypes.find((t) => t.id === formData.exam_type)
      if (examType) {
        setFormData((prev) => ({
          ...prev,
          max_marks: examType.default_max_marks,
          passing_marks: Math.round(examType.default_max_marks * 0.35),
        }))
      }
    }
  }, [formData.exam_type, isEditMode, examTypes])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Exam' : 'Create New Exam'}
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
            {/* Exam Type */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Exam Type <span className="text-red-500">*</span>
              </label>
              <select
                name="exam_type"
                value={formData.exam_type}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.exam_type ? 'border-red-500' : 'border-border'
                }`}
              >
                <option value="">Select exam type</option>
                {examTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
              {errors.exam_type && (
                <p className="text-sm text-red-500 mt-1">{errors.exam_type}</p>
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

            {/* Class */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Class <span className="text-red-500">*</span>
              </label>
              <select
                name="class_assigned"
                value={formData.class_assigned}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.class_assigned ? 'border-red-500' : 'border-border'
                }`}
              >
                <option value="">Select class</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
              {errors.class_assigned && (
                <p className="text-sm text-red-500 mt-1">{errors.class_assigned}</p>
              )}
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Subject <span className="text-red-500">*</span>
              </label>
              <select
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.subject ? 'border-red-500' : 'border-border'
                }`}
              >
                <option value="">Select subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
              {errors.subject && (
                <p className="text-sm text-red-500 mt-1">{errors.subject}</p>
              )}
            </div>

            {/* Exam Name */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Exam Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="e.g., Unit Test 1 - Class 10A - Mathematics"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.name ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.name && (
                <p className="text-sm text-red-500 mt-1">{errors.name}</p>
              )}
            </div>

            {/* Max Marks & Passing Marks */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Maximum Marks <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="max_marks"
                  value={formData.max_marks}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="1"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.max_marks ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.max_marks && (
                  <p className="text-sm text-red-500 mt-1">{errors.max_marks}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Passing Marks <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="passing_marks"
                  value={formData.passing_marks}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="0"
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                    errors.passing_marks ? 'border-red-500' : 'border-border'
                  }`}
                />
                {errors.passing_marks && (
                  <p className="text-sm text-red-500 mt-1">{errors.passing_marks}</p>
                )}
              </div>
            </div>

            {/* Exam Date */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Exam Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="exam_date"
                value={formData.exam_date}
                onChange={handleChange}
                disabled={isLoading}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                  errors.exam_date ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.exam_date && (
                <p className="text-sm text-red-500 mt-1">{errors.exam_date}</p>
              )}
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
              {isEditMode ? 'Update Exam' : 'Create Exam'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
