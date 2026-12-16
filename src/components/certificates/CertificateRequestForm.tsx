/**
 * Certificate Request Form Component
 *
 * Form for requesting a new certificate
 */

import { useState, useEffect } from 'react'
import { type Student } from '@/services/api/academicsApi'
import { type CertificateTemplateListItem } from '@/types/certificate.types'
import { Loader2, Send } from 'lucide-react'

interface CertificateRequestFormProps {
  students?: Student[]
  templates: CertificateTemplateListItem[]
  onSubmit: (data: { student: string; template: string; purpose: string }) => Promise<void>
  isLoading?: boolean
  currentStudentId?: string
}

export function CertificateRequestForm({
  students = [],
  templates,
  onSubmit,
  isLoading = false,
  currentStudentId,
}: CertificateRequestFormProps) {
  const [selectedStudent, setSelectedStudent] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [purpose, setPurpose] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (currentStudentId) {
      setSelectedStudent(currentStudentId)
    }
  }, [currentStudentId])

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!selectedStudent) {
      newErrors.student = 'Please select a student'
    }
    if (!selectedTemplate) {
      newErrors.template = 'Please select a certificate type'
    }
    if (!purpose.trim()) {
      newErrors.purpose = 'Please enter the purpose'
    } else if (purpose.trim().length < 10) {
      newErrors.purpose = 'Purpose must be at least 10 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) {
      return
    }

    await onSubmit({
      student: selectedStudent,
      template: selectedTemplate,
      purpose: purpose.trim(),
    })

    // Reset form
    if (!currentStudentId) {
      setSelectedStudent('')
    }
    setSelectedTemplate('')
    setPurpose('')
    setErrors({})
  }

  const activeTemplates = templates.filter(t => t.is_active)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Student Selection (only show if not pre-selected) */}
      {!currentStudentId && students.length > 0 && (
        <div>
          <label htmlFor="student" className="block text-sm font-medium text-foreground mb-2">
            Select Student <span className="text-red-500">*</span>
          </label>
          <select
            id="student"
            value={selectedStudent}
            onChange={(e) => {
              setSelectedStudent(e.target.value)
              setErrors(prev => ({ ...prev, student: '' }))
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 ${
              errors.student ? 'border-red-500' : 'border-border'
            }`}
            disabled={isLoading}
          >
            <option value="">-- Select Student --</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name} ({student.admission_number})
              </option>
            ))}
          </select>
          {errors.student && (
            <p className="mt-1 text-sm text-red-500">{errors.student}</p>
          )}
        </div>
      )}

      {/* Certificate Type Selection */}
      <div>
        <label htmlFor="template" className="block text-sm font-medium text-foreground mb-2">
          Certificate Type <span className="text-red-500">*</span>
        </label>
        <select
          id="template"
          value={selectedTemplate}
          onChange={(e) => {
            setSelectedTemplate(e.target.value)
            setErrors(prev => ({ ...prev, template: '' }))
          }}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 ${
            errors.template ? 'border-red-500' : 'border-border'
          }`}
          disabled={isLoading}
        >
          <option value="">-- Select Certificate Type --</option>
          {activeTemplates.map(template => (
            <option key={template.id} value={template.id}>
              {template.name} - {template.certificate_type_display}
            </option>
          ))}
        </select>
        {errors.template && (
          <p className="mt-1 text-sm text-red-500">{errors.template}</p>
        )}
      </div>

      {/* Purpose */}
      <div>
        <label htmlFor="purpose" className="block text-sm font-medium text-foreground mb-2">
          Purpose <span className="text-red-500">*</span>
        </label>
        <textarea
          id="purpose"
          rows={4}
          value={purpose}
          onChange={(e) => {
            setPurpose(e.target.value)
            setErrors(prev => ({ ...prev, purpose: '' }))
          }}
          placeholder="Please specify the purpose for requesting this certificate"
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none ${
            errors.purpose ? 'border-red-500' : 'border-border'
          }`}
          disabled={isLoading}
        />
        {errors.purpose && (
          <p className="mt-1 text-sm text-red-500">{errors.purpose}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          Minimum 10 characters required
        </p>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Submit Request
          </>
        )}
      </button>
    </form>
  )
}
