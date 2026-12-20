import { formatMoney } from '@/lib/format'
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
  GraduationCap,
  Calendar,
  CreditCard,
  Bus,
  MessageSquare,
  FileCheck,
  ClipboardList,
  Award,
  BookOpen,
  UserMinus,
  CheckCircle,
  Users,
} from 'lucide-react'
import { workflowApi } from '../../services/api/workflowApi'
import type { RequestType, CreateRequestPayload, StudentMinimal } from '../../types/workflow.types'
import { useAuth } from '../../contexts/AuthContext'

interface RequestFormProps {
  onBack?: () => void
  onSuccess?: (requestId: string) => void
  preselectedTypeId?: string
  preselectedStudentIds?: string[]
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
  preselectedStudentIds,
}: RequestFormProps) {
  const { user } = useAuth()
  const isParent = user?.role === 'parent'

  const [requestTypes, setRequestTypes] = useState<RequestType[]>([])
  const [selectedType, setSelectedType] = useState<RequestType | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Children state (for parent users)
  const [children, setChildren] = useState<StudentMinimal[]>([])
  const [loadingChildren, setLoadingChildren] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal')
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(preselectedStudentIds || [])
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

    const fetchChildren = async () => {
      if (!isParent) {return}

      try {
        setLoadingChildren(true)
        const response = await workflowApi.getMyChildren()
        setChildren(response.children)

        // Auto-select all children if only one child
        if (response.children.length === 1 && selectedStudentIds.length === 0) {
          setSelectedStudentIds([response.children[0].id])
        }
      } catch (err) {
        console.error('Failed to fetch children:', err)
      } finally {
        setLoadingChildren(false)
      }
    }

    fetchRequestTypes()
    fetchChildren()
  }, [preselectedTypeId, isParent])

  const handleTypeSelect = (typeId: string) => {
    const type = requestTypes.find((rt) => rt.id === typeId)
    setSelectedType(type || null)
    setFormData({})
    setTitle('')
    setDescription('')
  }

  const handleStudentToggle = (studentId: string) => {
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId)
      } 
        return [...prev, studentId]
      
    })
  }

  const handleSelectAllStudents = () => {
    if (selectedStudentIds.length === children.length) {
      setSelectedStudentIds([])
    } else {
      setSelectedStudentIds(children.map((c) => c.id))
    }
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

  // Get icon for request type based on slug or category
  const getRequestTypeIcon = (rt: RequestType) => {
    const slug = rt.slug?.toLowerCase() || ''
    const category = rt.category?.toLowerCase() || ''

    // Based on slug
    if (slug.includes('transfer') || slug.includes('tc')) {return UserMinus}
    if (slug.includes('leave')) {return Calendar}
    if (slug.includes('certificate')) {return Award}
    if (slug.includes('fee') || slug.includes('payment')) {return CreditCard}
    if (slug.includes('transport') || slug.includes('bus')) {return Bus}
    if (slug.includes('exam')) {return ClipboardList}
    if (slug.includes('admission')) {return GraduationCap}
    if (slug.includes('complaint') || slug.includes('feedback')) {return MessageSquare}
    if (slug.includes('document')) {return FileCheck}
    if (slug.includes('book') || slug.includes('library')) {return BookOpen}

    // Based on category
    if (category === 'academic') {return GraduationCap}
    if (category === 'administrative') {return FileCheck}
    if (category === 'financial') {return CreditCard}
    if (category === 'transport') {return Bus}
    if (category === 'communication') {return MessageSquare}

    return FileText
  }

  // Get color for request type based on category
  const getRequestTypeColor = (rt: RequestType) => {
    const category = rt.category?.toLowerCase() || ''

    switch (category) {
      case 'academic':
        return { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'text-blue-600', selectedBg: 'bg-blue-100', selectedBorder: 'border-blue-500' }
      case 'administrative':
        return { bg: 'bg-purple-50', border: 'border-purple-200', icon: 'text-purple-600', selectedBg: 'bg-purple-100', selectedBorder: 'border-purple-500' }
      case 'financial':
        return { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: 'text-emerald-600', selectedBg: 'bg-emerald-100', selectedBorder: 'border-emerald-500' }
      case 'transport':
        return { bg: 'bg-amber-50', border: 'border-amber-200', icon: 'text-amber-600', selectedBg: 'bg-amber-100', selectedBorder: 'border-amber-500' }
      case 'communication':
        return { bg: 'bg-cyan-50', border: 'border-cyan-200', icon: 'text-cyan-600', selectedBg: 'bg-cyan-100', selectedBorder: 'border-cyan-500' }
      default:
        return { bg: 'bg-gray-50', border: 'border-gray-200', icon: 'text-gray-600', selectedBg: 'bg-gray-100', selectedBorder: 'border-gray-500' }
    }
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

  const handleSubmit = async (asDraft = true) => {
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
        students: selectedStudentIds.length > 0 ? selectedStudentIds : undefined,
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
        {/* Request Type Selection - Card Grid */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-3">
            Request Type <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {requestTypes.map((rt) => {
              const Icon = getRequestTypeIcon(rt)
              const colors = getRequestTypeColor(rt)
              const isSelected = selectedType?.id === rt.id

              return (
                <button
                  key={rt.id}
                  onClick={() => handleTypeSelect(rt.id)}
                  className={`
                    relative p-4 rounded-xl border-2 text-left transition-all duration-200
                    hover:shadow-md hover:scale-[1.02]
                    ${isSelected
                      ? `${colors.selectedBg} ${colors.selectedBorder} shadow-md`
                      : `${colors.bg} ${colors.border} hover:border-gray-300`
                    }
                  `}
                >
                  {/* Selected indicator */}
                  {isSelected && (
                    <div className="absolute top-2 right-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    </div>
                  )}

                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center mb-3`}>
                    <Icon className={`w-5 h-5 ${colors.icon}`} />
                  </div>

                  {/* Name */}
                  <h3 className="font-medium text-sm text-foreground line-clamp-2 mb-1">
                    {rt.name}
                  </h3>

                  {/* Category badge */}
                  <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full ${colors.bg} ${colors.icon}`}>
                    {rt.category_name || rt.category}
                  </span>

                  {/* Payment indicator */}
                  {rt.requires_payment && (
                    <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                      <CreditCard className="w-3 h-3" />
                      <span>{formatMoney(rt.payment_amount)}</span>
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* Selected type description */}
          {selectedType?.description && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>{selectedType.name}:</strong> {selectedType.description}
              </p>
            </div>
          )}
        </div>

        {selectedType && (
          <>
            {/* Child Selection - Only for Parent users */}
            {isParent && children.length > 0 && (
              <div className="border-t border-border pt-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Users className="w-4 h-4" />
                    Select Child(ren) for this Request
                  </label>
                  {children.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSelectAllStudents}
                      className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
                    >
                      {selectedStudentIds.length === children.length ? 'Deselect All' : 'Select All'}
                    </button>
                  )}
                </div>

                {loadingChildren ? (
                  <div className="flex items-center gap-2 py-4">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                    <span className="text-sm text-muted-foreground">Loading children...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {children.map((child) => {
                      const isSelected = selectedStudentIds.includes(child.id)
                      return (
                        <label
                          key={child.id}
                          className={`
                            flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all
                            ${isSelected
                              ? 'bg-blue-50 border-blue-500 shadow-sm'
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                            }
                          `}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleStudentToggle(child.id)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-foreground">
                              {child.first_name} {child.last_name}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>Adm: {child.admission_number}</span>
                              {child.current_class_name && (
                                <>
                                  <span>•</span>
                                  <span>{child.current_class_name}</span>
                                </>
                              )}
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle className="w-5 h-5 text-blue-500 shrink-0" />
                          )}
                        </label>
                      )
                    })}
                  </div>
                )}

                {selectedStudentIds.length === 0 && !loadingChildren && (
                  <p className="mt-2 text-sm text-amber-600 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    Please select at least one child for this request
                  </p>
                )}
              </div>
            )}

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
