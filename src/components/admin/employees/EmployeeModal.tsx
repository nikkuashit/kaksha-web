/**
 * EmployeeModal - Modal for creating and editing employee profiles
 */

import { useState, useEffect } from 'react'
import {
  BaseModal,
  InputField,
  SelectField,
  TextareaField,
  FormGrid,
  FormSection,
  CheckboxField,
  Button,
} from '../../shared'
import type { EmployeeProfile, Department, Designation } from '../../../types/hr.types'
import type { UserProfile } from '../../../services/api/authService'
import {
  EmployeeFormData,
  getDefaultEmployeeForm,
  EMPLOYMENT_STATUSES,
  EMPLOYMENT_TYPES,
} from '../../../hooks/useEmployees'

interface EmployeeModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (formData: EmployeeFormData) => Promise<boolean>
  mode: 'create' | 'edit'
  employee?: EmployeeProfile | null
  departments: Department[]
  designations: Designation[]
  employees: EmployeeProfile[]
  users: UserProfile[]
  initialFormData?: EmployeeFormData
}

export function EmployeeModal({
  isOpen,
  onClose,
  onSubmit,
  mode,
  employee,
  departments,
  designations,
  employees,
  users,
  initialFormData,
}: EmployeeModalProps) {
  const [formData, setFormData] = useState<EmployeeFormData>(
    initialFormData || getDefaultEmployeeForm()
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialFormData) {
      setFormData(initialFormData)
    } else {
      setFormData(getDefaultEmployeeForm())
    }
  }, [initialFormData, isOpen])

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      const success = await onSubmit(formData)
      if (success) {
        onClose()
      }
    } catch (error) {
      console.error('Failed to submit:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateField = <K extends keyof EmployeeFormData>(
    field: K,
    value: EmployeeFormData[K]
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const showExitInfo = formData.employment_status === 'resigned' || formData.employment_status === 'terminated'

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'create' ? 'Add Employee Profile' : `Edit Employee: ${employee?.name}`}
      size="xl"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            isLoading={isSubmitting}
            loadingText={mode === 'create' ? 'Creating...' : 'Saving...'}
          >
            {mode === 'create' ? 'Create Employee' : 'Save Changes'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Edit Mode: Show Employee Info */}
        {mode === 'edit' && employee && (
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-lg font-medium text-primary">
                  {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              </div>
              <div>
                <p className="font-medium">{employee.name}</p>
                <p className="text-sm text-muted-foreground">{employee.email}</p>
                <p className="text-sm text-muted-foreground">Code: {employee.employee_code}</p>
              </div>
            </div>
          </div>
        )}

        {/* Create Mode: User Selection */}
        {mode === 'create' && (
          <>
            <SelectField
              label="User"
              required
              value={formData.user_id?.toString() || ''}
              onChange={(e) => updateField('user_id', parseInt(e.target.value, 10) || null)}
              options={users.map((user) => ({
                value: user.pk,
                label: `${user.first_name} ${user.last_name} (${user.email})`,
              }))}
              placeholder="Select a user"
              hint="Select a user to create their employee profile"
            />

            <InputField
              label="Employee Code"
              required
              value={formData.employee_code}
              onChange={(e) => updateField('employee_code', e.target.value)}
              placeholder="e.g., EMP001"
            />
          </>
        )}

        {/* Department & Designation */}
        <FormGrid columns={2}>
          <SelectField
            label="Department"
            value={formData.department}
            onChange={(e) => updateField('department', e.target.value)}
            options={departments.map((dept) => ({
              value: dept.id,
              label: dept.name,
            }))}
            placeholder="Select department"
          />
          <SelectField
            label="Designation"
            value={formData.designation}
            onChange={(e) => updateField('designation', e.target.value)}
            options={designations.map((desg) => ({
              value: desg.id,
              label: desg.name,
            }))}
            placeholder="Select designation"
          />
        </FormGrid>

        {/* Department Head & Reports To */}
        <FormGrid columns={2}>
          <CheckboxField
            id={`${mode}_is_department_head`}
            label="Department Head"
            checked={formData.is_department_head}
            onChange={(e) => updateField('is_department_head', e.target.checked)}
          />
          <SelectField
            label="Reports To"
            value={formData.reports_to}
            onChange={(e) => updateField('reports_to', e.target.value)}
            options={employees
              .filter(emp => mode === 'create' || emp.id !== employee?.id)
              .map((emp) => ({
                value: emp.id,
                label: `${emp.name} (${emp.designation_name || 'No designation'})`,
              }))}
            placeholder={mode === 'edit' ? 'No manager' : 'Select manager'}
          />
        </FormGrid>

        {/* Dates */}
        <FormGrid columns={2}>
          <InputField
            label="Joining Date"
            required={mode === 'create'}
            type="date"
            value={formData.joining_date}
            onChange={(e) => updateField('joining_date', e.target.value)}
            disabled={mode === 'edit'}
          />
          <InputField
            label="Confirmation Date"
            type="date"
            value={formData.confirmation_date}
            onChange={(e) => updateField('confirmation_date', e.target.value)}
          />
        </FormGrid>

        {/* Employment Type & Status */}
        <FormGrid columns={2}>
          <SelectField
            label="Employment Type"
            value={formData.employment_type}
            onChange={(e) => updateField('employment_type', e.target.value as typeof formData.employment_type)}
            options={EMPLOYMENT_TYPES}
          />
          <SelectField
            label="Employment Status"
            value={formData.employment_status}
            onChange={(e) => updateField('employment_status', e.target.value as typeof formData.employment_status)}
            options={EMPLOYMENT_STATUSES.map(s => ({ value: s.value, label: s.label }))}
          />
        </FormGrid>

        {/* Work Days */}
        <InputField
          label="Work Days Per Week"
          type="number"
          min={1}
          max={7}
          value={formData.work_days_per_week}
          onChange={(e) => updateField('work_days_per_week', parseInt(e.target.value, 10) || 5)}
        />

        {/* Exit Information (visible when status is resigned/terminated) */}
        {showExitInfo && (
          <FormSection title="Exit Information">
            <FormGrid columns={2}>
              <InputField
                label="Resignation Date"
                type="date"
                value={formData.resignation_date}
                onChange={(e) => updateField('resignation_date', e.target.value)}
              />
              <InputField
                label="Last Working Date"
                type="date"
                value={formData.last_working_date}
                onChange={(e) => updateField('last_working_date', e.target.value)}
              />
            </FormGrid>
            <TextareaField
              label="Exit Reason"
              value={formData.exit_reason}
              onChange={(e) => updateField('exit_reason', e.target.value)}
              rows={3}
            />
          </FormSection>
        )}
      </div>
    </BaseModal>
  )
}
