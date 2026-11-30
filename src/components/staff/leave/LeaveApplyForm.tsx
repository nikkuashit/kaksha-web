/**
 * LeaveApplyForm - Form for staff to apply for leave
 * Uses TanStack Query hooks and React Hook Form with Zod validation
 */

import { useState } from 'react'
import { Upload, FileText, X, Send, Calendar as CalendarIcon } from 'lucide-react'
import { toast } from 'sonner'
import { useLeaveTypes, useCreateLeaveRequest, useSubmitLeaveRequest, calculateLeaveDays } from '@/hooks/useLeave'
import { DatePicker } from '@/components/ui/date-picker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import type { LeaveDurationType } from '@/types/hr.types'

const DURATION_TYPE_OPTIONS = [
  { value: 'full_day', label: 'Full Day' },
  { value: 'first_half', label: 'First Half' },
  { value: 'second_half', label: 'Second Half' },
]

export function LeaveApplyForm() {
  const [leaveType, setLeaveType] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [startDurationType, setStartDurationType] = useState<LeaveDurationType>('full_day')
  const [endDurationType, setEndDurationType] = useState<LeaveDurationType>('full_day')
  const [reason, setReason] = useState('')
  const [contactDuringLeave, setContactDuringLeave] = useState('')
  const [document, setDocument] = useState<File | null>(null)

  const { data: leaveTypes = [], isLoading: isLoadingTypes } = useLeaveTypes({ is_active: true, is_applyable: true })
  const createMutation = useCreateLeaveRequest()
  const submitMutation = useSubmitLeaveRequest()

  const selectedType = leaveTypes.find(t => t.id === leaveType)
  const estimatedDays = calculateLeaveDays(startDate, endDate, startDurationType, endDurationType)

  const resetForm = () => {
    setLeaveType('')
    setStartDate('')
    setEndDate('')
    setStartDurationType('full_day')
    setEndDurationType('full_day')
    setReason('')
    setContactDuringLeave('')
    setDocument(null)
  }

  const handleSubmit = async (submitImmediately: boolean) => {
    if (!leaveType || !startDate || !endDate || !reason) {
      toast.error('Please fill in all required fields')
      return
    }

    if (selectedType?.requires_document && !document) {
      toast.error('Supporting document is required for this leave type')
      return
    }

    try {
      const request = await createMutation.mutateAsync({
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        start_duration_type: startDurationType,
        end_duration_type: endDurationType,
        reason,
        contact_during_leave: contactDuringLeave,
        document: document || undefined,
      })

      if (submitImmediately) {
        await submitMutation.mutateAsync(request.id)
      }

      resetForm()
    } catch (error) {
      console.error('Failed to create leave request:', error)
    }
  }

  const isSubmitting = createMutation.isPending || submitMutation.isPending

  return (
    <Card>
      <CardHeader>
        <CardTitle>Apply for Leave</CardTitle>
        <CardDescription>Fill in the details to request time off</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Leave Type */}
        <div>
          <label htmlFor="leave_type" className="block text-sm font-medium mb-1.5">
            Leave Type <span className="text-red-600">*</span>
          </label>
          <select
            id="leave_type"
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
            disabled={isLoadingTypes}
            className="w-full px-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="">Select leave type</option>
            {leaveTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} ({type.code})
              </option>
            ))}
          </select>
        </div>

        {selectedType && (
          <div className="text-sm flex gap-4 text-muted-foreground">
            {selectedType.is_paid ? (
              <span className="text-green-600">Paid Leave</span>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DatePicker
            label="Start Date"
            required
            value={startDate}
            onChange={(date) => setStartDate(date)}
            minDate={new Date()}
            placeholder="Select start date"
          />
          <DatePicker
            label="End Date"
            required
            value={endDate}
            onChange={(date) => setEndDate(date)}
            minDate={startDate ? new Date(startDate) : new Date()}
            placeholder="Select end date"
          />
        </div>

        {/* Duration Types */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="start_duration" className="block text-sm font-medium mb-1.5">
              Start Day Type
            </label>
            <select
              id="start_duration"
              value={startDurationType}
              onChange={(e) => setStartDurationType(e.target.value as LeaveDurationType)}
              className="w-full px-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {DURATION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="end_duration" className="block text-sm font-medium mb-1.5">
              End Day Type
            </label>
            <select
              id="end_duration"
              value={endDurationType}
              onChange={(e) => setEndDurationType(e.target.value as LeaveDurationType)}
              disabled={startDate === endDate}
              className="w-full px-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-muted disabled:cursor-not-allowed"
            >
              {DURATION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Estimated Days */}
        {startDate && endDate && estimatedDays > 0 && (
          <div className="p-3 bg-green-50 rounded-lg flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-green-600" />
            <p className="text-sm text-green-700">
              <strong>Estimated Leave Days:</strong> {estimatedDays} day(s)
            </p>
          </div>
        )}

        {/* Reason */}
        <div>
          <label htmlFor="reason" className="block text-sm font-medium mb-1.5">
            Reason <span className="text-red-600">*</span>
          </label>
          <textarea
            id="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full px-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            placeholder="Please provide a reason for your leave request..."
          />
        </div>

        {/* Contact */}
        <div>
          <label htmlFor="contact" className="block text-sm font-medium mb-1.5">
            Contact During Leave
          </label>
          <input
            type="text"
            id="contact"
            value={contactDuringLeave}
            onChange={(e) => setContactDuringLeave(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            placeholder="Phone number or alternative contact"
          />
        </div>

        {/* Document Upload */}
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Supporting Document
            {selectedType?.requires_document && <span className="text-red-600 ml-0.5">*</span>}
          </label>
          <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
            {document ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-5 h-5 text-green-600" />
                <span className="text-sm">{document.name}</span>
                <button
                  type="button"
                  onClick={() => setDocument(null)}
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
                    if (file) setDocument(file)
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
      </CardContent>
      <CardFooter className="flex justify-end gap-3">
        <Button variant="outline" onClick={resetForm} disabled={isSubmitting}>
          Clear Form
        </Button>
        <Button
          variant="outline"
          onClick={() => handleSubmit(false)}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save as Draft'}
        </Button>
        <Button
          onClick={() => handleSubmit(true)}
          disabled={isSubmitting}
          className="bg-green-600 hover:bg-green-700"
        >
          {isSubmitting ? (
            'Submitting...'
          ) : (
            <>
              <Send className="w-4 h-4 mr-2" />
              Submit Request
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
