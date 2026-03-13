/**
 * Request Form Component
 *
 * Dynamic form for creating new requests based on request type schema.
 */

import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  FileText,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  Loader2,
  Save,
  Send,
} from 'lucide-react'
import { workflowApi } from '../../services/api/workflowApi'
import type { RequestType, CreateRequestPayload } from '../../types/workflow.types'

interface RequestFormProps {
  onBack?: () => void
  onSuccess?: (requestId: string) => void
  preselectedTypeId?: string
  preselectedStudentId?: string
}

interface FormField {
  name: string
  label: string
  type: 'text' | 'number' | 'email' | 'date' | 'select' | 'textarea' | 'checkbox'
  required?: boolean
  options?: { value: string; label: string }[]
  placeholder?: string
  min?: number
  max?: number
}

export function RequestForm({
  onBack,
  onSuccess,
  preselectedTypeId,
  preselectedStudentId,
}: RequestFormProps) {
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([])
  const [selectedType, setSelectedType] = useState<RequestType | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal')
  const [studentId, setStudentId] = useState(preselectedStudentId || '')
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [attachments, setAttachments] = useState<File[]>([])

  useEffect(() => {
    const fetchRequestTypes = async () => {
      try {
        setLoading(true)
        const response = await workflowApi.getRequestTypes()
        // API returns RequestType[] directly
        setRequestTypes(response)

        if (preselectedTypeId) {
          const preselected = response.find((rt) => rt.id === preselectedTypeId)
          if (preselected) {
            setSelectedType(preselected)
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load request types')
      } finally {
        setLoading(false)
      }
    }

    fetchRequestTypes()
  }, [preselectedTypeId])

  const handleTypeSelect = (typeId: string) => {
    const type = requestTypes.find((rt) => rt.id === typeId)
    setSelectedType(type || null)
    setFormData({})
    setTitle('')
    setDescription('')
  }

  const handleFieldChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }))
  }

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
      setAttachments((prev) => [...prev, ...newFiles])
    }
    e.target.value = '' // Reset input
  }

  const handleFileRemove = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  const validateForm = (): boolean => {
    if (!selectedType) {
      setError('Please select a request type')
      return false
    }

    if (!title.trim()) {
      setError('Please enter a title')
      return false
    }

    // Validate required fields from schema
    if (selectedType.form_schema?.fields) {
      for (const field of selectedType.form_schema.fields as FormField[]) {
        if (field.required && !formData[field.name]) {
          setError(`${field.label} is required`)
          return false
        }
      }
    }

    return true
  }

  const handleSubmit = async (asDraft: boolean = true) => {
    setError(null)

    if (!validateForm()) {
      return
    }

    try {
      setSubmitting(true)

      const payload: CreateRequestPayload = {
        request_type: selectedType!.id,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        student: studentId || undefined,
        form_data: formData,
      }

      const response = await workflowApi.createRequest(payload)

      // Upload attachments if any
      if (attachments.length > 0 && response.id) {
        for (const file of attachments) {
          await workflowApi.addAttachment(response.id, file)
        }
      }

      // Submit if not saving as draft
      if (!asDraft && response.id) {
        await workflowApi.submitRequest(response.id)
      }

      onSuccess?.(response.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request')
    } finally {
      setSubmitting(false)
    }
  }

  const renderField = (field: FormField) => {
    const value = formData[field.name] ?? ''

    switch (field.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'date':
        return (
          <input
            type={field.type}
            value={value}
            onChange={(e) =>
              handleFieldChange(
                field.name,
                field.type === 'number' ? Number(e.target.value) : e.target.value
              )
            }
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )

      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        )

      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleFieldChange(field.name, e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select {field.label}</option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )

      case 'checkbox':
        return (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => handleFieldChange(field.name, e.target.checked)}
              className="w-4 h-4 text-blue-600 border-border rounded focus:ring-blue-500"
            />
            <span className="text-sm text-foreground">{field.placeholder || 'Yes'}</span>
          </label>
        )

      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-border p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
          <span className="ml-3 text-muted-foreground">Loading...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-border">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-foreground" />
            <h1 className="text-lg font-semibold text-foreground">New Request</h1>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Form Content */}
      <div className="p-6 space-y-6">
        {/* Request Type Selection */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Request Type <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedType?.id || ''}
            onChange={(e) => handleTypeSelect(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a request type</option>
            {requestTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.name} - {rt.category_name}
              </option>
            ))}
          </select>
          {selectedType?.description && (
            <p className="mt-1 text-xs text-muted-foreground">{selectedType.description}</p>
          )}
        </div>

        {selectedType && (
          <>
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief title for your request"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide additional details about your request..."
                rows={3}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Priority</label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as 'low' | 'normal' | 'high' | 'urgent')
                }
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {/* Dynamic Form Fields */}
            {selectedType.form_schema?.fields &&
              (selectedType.form_schema.fields as FormField[]).length > 0 && (
                <div className="border-t border-border pt-6">
                  <h3 className="text-sm font-medium text-foreground mb-4">
                    {selectedType.name} Details
                  </h3>
                  <div className="space-y-4">
                    {(selectedType.form_schema.fields as FormField[]).map((field) => (
                      <div key={field.name}>
                        <label className="block text-sm font-medium text-foreground mb-2">
                          {field.label}
                          {field.required && <span className="text-red-500"> *</span>}
                        </label>
                        {renderField(field)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Attachments */}
            <div className="border-t border-border pt-6">
              <label className="block text-sm font-medium text-foreground mb-2">Attachments</label>
              <div className="space-y-2">
                {attachments.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button
                      onClick={() => handleFileRemove(index)}
                      className="p-1 text-muted-foreground hover:text-red-500 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50/50 transition-colors">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Add attachment</span>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileAdd}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  Accepted formats: PDF, DOC, DOCX, JPG, PNG (Max 5MB each)
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer Actions */}
      {selectedType && (
        <div className="px-6 py-4 border-t border-border bg-muted/30 flex items-center justify-end gap-2">
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              disabled={submitting}
            >
              Cancel
            </button>
          )}
          <button
            onClick={() => handleSubmit(true)}
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2 text-sm text-foreground border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save as Draft
          </button>
          <button
            onClick={() => handleSubmit(false)}
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Submit Request
          </button>
        </div>
      )}
    </div>
  )
}

export default RequestForm
