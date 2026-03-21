/**
 * ReviewStep - Step 4: Review and confirm
 */

import {
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  Briefcase,
  Users,
  User,
  Wand2,
  Mail,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_DISPLAY_NAMES } from '../../../../config/permissions'
import type { ReviewStepProps } from '../userFormTypes'

const getRoleIcon = (role: string): LucideIcon => {
  switch (role) {
    case 'school_admin': return ShieldCheck
    case 'school_staff': return Briefcase
    case 'parent': return Users
    default: return User
  }
}

export function ReviewStep({
  register,
  watchedValues,
  selectedRole,
  autoGenerate,
  showPassword,
  setShowPassword,
  departments,
  designations,
  employees,
}: ReviewStepProps) {
  const RoleIcon = getRoleIcon(selectedRole)

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="font-medium text-green-800">Ready to Create User</span>
        </div>
        <p className="text-sm text-green-700 mt-1">
          Please review the information below and click "Create User" to proceed.
        </p>
      </div>

      {/* Summary Card */}
      <div className="bg-muted/30 rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/50">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <RoleIcon className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                {watchedValues.first_name} {watchedValues.last_name}
              </h3>
              <p className="text-sm text-muted-foreground">{watchedValues.email}</p>
              <span className="inline-flex mt-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded">
                {ROLE_DISPLAY_NAMES[selectedRole]}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Username:</span>
            {autoGenerate ? (
              <p className="font-medium">
                <span className="flex items-center gap-1">
                  <Wand2 className="w-3 h-3 text-primary" />
                  <span className="text-primary">Auto-generated</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {selectedRole === 'parent' && `parent_${watchedValues.phone?.replace(/\D/g, '').slice(-10) || 'xxxxxxxxxx'}`}
                  {(selectedRole === 'school_staff' || selectedRole === 'school_admin') && `staff_${watchedValues.employee_id?.toLowerCase() || 'empxxx'}`}
                </span>
              </p>
            ) : (
              <p className="font-medium">{watchedValues.username}</p>
            )}
          </div>
          <div>
            <span className="text-muted-foreground">Password:</span>
            {autoGenerate ? (
              <p className="font-medium">
                <span className="flex items-center gap-1">
                  <Wand2 className="w-3 h-3 text-primary" />
                  <span className="text-primary">Auto-generated</span>
                </span>
                <span className="text-xs text-muted-foreground">Secure 8-char password</span>
              </p>
            ) : (
              <p className="font-medium font-mono">
                {showPassword ? watchedValues.password : '********'}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="ml-2 text-primary"
                >
                  {showPassword ? <EyeOff className="w-3 h-3 inline" /> : <Eye className="w-3 h-3 inline" />}
                </button>
              </p>
            )}
          </div>
          {watchedValues.phone && (
            <div>
              <span className="text-muted-foreground">Phone:</span>
              <p className="font-medium">{watchedValues.phone}</p>
            </div>
          )}
          <div>
            <span className="text-muted-foreground">Status:</span>
            <p className="font-medium">
              {watchedValues.is_active ? (
                <span className="text-green-600">Active</span>
              ) : (
                <span className="text-yellow-600">Inactive</span>
              )}
            </p>
          </div>

          {(selectedRole === 'school_staff' || selectedRole === 'school_admin') && (
            <>
              {watchedValues.department && (
                <div>
                  <span className="text-muted-foreground">Department:</span>
                  <p className="font-medium">
                    {departments.find(d => d.id === watchedValues.department)?.name || '-'}
                  </p>
                </div>
              )}
              {watchedValues.designation && (
                <div>
                  <span className="text-muted-foreground">Designation:</span>
                  <p className="font-medium">
                    {designations.find(d => d.id === watchedValues.designation)?.name || '-'}
                  </p>
                </div>
              )}
              {watchedValues.reports_to && (
                <div>
                  <span className="text-muted-foreground">Reports To:</span>
                  <p className="font-medium">
                    {employees.find(e => e.id === watchedValues.reports_to)?.name || '-'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Auto-generate notice */}
      {autoGenerate && (
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
          <div className="flex items-start gap-3">
            <Wand2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-foreground">Credentials will be generated</h4>
              <p className="text-sm text-muted-foreground mt-1">
                After creation, a modal will display the generated username and password.
                Make sure to save or share these credentials as the password cannot be retrieved later.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Email Notification Option */}
      <div className="p-4 bg-muted/30 rounded-lg border border-border">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            {...register('send_welcome_email')}
            className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50 mt-0.5"
          />
          <div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Send Welcome Email</span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              User will receive an email with login instructions and credentials
            </p>
          </div>
        </label>
      </div>
    </div>
  )
}
