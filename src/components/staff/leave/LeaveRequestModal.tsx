/**
 * LeaveRequestModal - Modal for creating new leave requests
 */

import { useState } from 'react'
import { Upload, FileText, X, Send } from 'lucide-react'
import { BaseModal, InputField, SelectField, TextareaField, FormGrid, Button } from '../../shared'
import { DatePicker } from '../../ui/date-picker'
import type { LeaveType, LeaveDurationType } from '../../../types/hr.types'
import {
  LeaveRequestFormData,
  getDefaultLeaveRequestForm,
  calculateLeaveDays,
  DURATION_TYPE_OPTIONS,
} from '../../../hooks/useStaffLeave'

interface LeaveRequestModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: LeaveRequestFormData, submitImmediately?: boolean) => Promise<unknown>
  leaveTypes: LeaveType[]
  getLeaveTypeInfo: (typeId: string) => LeaveType | undefined
}

export function LeaveRequestModal({
  isOpen,
  onClose,
  onSubmit,
  leaveTypes,
  getLeaveTypeInfo,
}: LeaveRequestModalProps) {
  const [form, setForm] = useState<LeaveRequestFormData>(getDefaultLeaveRequestForm())
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (submitImmediately: boolean) => {
    if (!form.leave_type || !form.start_date || !form.end_date || !form.reason) {
      return
    }

    setIsSubmitting(true)
    try {
      await onSubmit(form, submitImmediately)
      setForm(getDefaultLeaveRequestForm())
      onClose()
    } catch (err) {
      console.error('Failed to create request:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = <K extends keyof LeaveRequestFormData>(
    field: K,
    value: LeaveRequestFormData[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const selectedType = form.leave_type ? getLeaveTypeInfo(form.leave_type) : null
  const estimatedDays = calculateLeaveDays(
    form.start_date,
    form.end_date,
    form.start_duration_type,
    form.end_duration_type
  )

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="New Leave Request"
      size="xl"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => handleSubmit(false)}
            isLoading={isSubmitting}
            loadingText="Saving..."
          >
            Save as Draft
          </Button>
          <Button
            icon={Send}
            onClick={() => handleSubmit(true)}
            isLoading={isSubmitting}
            loadingText="Submitting..."
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Submit Request
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Leave Type */}
        <SelectField
          label="Leave Type"
          required
          value={form.leave_type}
          onChange={(e) => updateField('leave_type', e.target.value)}
          options={leaveTypes.map(t => ({ value: t.id, label: `${t.name} (${t.code})` }))}
          placeholder="Select leave type"
        />

        {selectedType && (
          <div className="text-sm text-muted-foreground flex gap-4">
            {selectedType.is_paid ? (
              <span className="text-emerald-600">Paid Leave</span>
            ) : (
              <span className="text-orange-600">Unpaid Leave</span>
            )}
            {selectedType.min_days_notice > 0 && (
              <span>Min {selectedType.min_days_notice} days notice</span>
            )}
            {selectedType.requires_document && (
              <span className="text-blue-600">Document required</span>
            )}
          </div>
        )}

        {/* Dates */}
        <FormGrid columns={2}>
          <DatePicker
            label="Start Date"
            required
            value={form.start_date}
            onChange={(date) => updateField('start_date', date)}
            minDate={new Date()}
            placeholder="Select start date"
          />
          <DatePicker
            label="End Date"
            required
            value={form.end_date}
            onChange={(date) => updateField('end_date', date)}
            minDate={form.start_date ? new Date(form.start_date) : new Date()}
            placeholder="Select end date"
          />
        </FormGrid>

        {/* Duration Types */}
        <FormGrid columns={2}>
          <SelectField
            label="Start Day Type"
            value={form.start_duration_type}
            onChange={(e) => updateField('start_duration_type', e.target.value as LeaveDurationType)}
            options={DURATION_TYPE_OPTIONS}
          />
          <SelectField
            label="End Day Type"
            value={form.end_duration_type}
            onChange={(e) => updateField('end_duration_type', e.target.value as LeaveDurationType)}
            options={DURATION_TYPE_OPTIONS}
            disabled={form.start_date === form.end_date}
          />
        </FormGrid>

        {/* Estimated Days */}
        {form.start_date && form.end_date && estimatedDays > 0 && (
          <div className="p-3 bg-emerald-50 rounded-lg">
            <p className="text-sm text-emerald-700">
              <strong>Estimated Leave Days:</strong> {estimatedDays} day(s)
            </p>
          </div>
        )}

        {/* Reason */}
        <TextareaField
          label="Reason"
          required
          value={form.reason}
          onChange={(e) => updateField('reason', e.target.value)}
          rows={3}
          placeholder="Please provide a reason for your leave request..."
        />

        {/* Contact */}
        <InputField
          label="Contact During Leave"
          value={form.contact_during_leave}
          onChange={(e) => updateField('contact_during_leave', e.target.value)}
          placeholder="Phone number or alternative contact"
        />

        {/* Document Upload */}
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Supporting Document
            {selectedType?.requires_document && <span className="text-destructive ml-0.5">*</span>}
          </label>
          <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
            {form.document ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <span className="text-sm">{form.document.name}</span>
                <button
                  onClick={() => updateField('document', null)}
                  className="p-1 hover:bg-muted rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="cursor-pointer">
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) updateField('document', file)
                  }}
                />
                <div className="flex flex-col items-center gap-2">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload or drag and drop
                  </span>
                  <span className="text-xs text-muted-foreground">
                    PDF, JPG, PNG, DOC up to 5MB
                  </span>
                </div>
              </label>
            )}
          </div>
        </div>
      </div>
    </BaseModal>
  )
}
