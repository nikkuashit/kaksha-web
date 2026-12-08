/**
 * RoleDetailsStep - Step 3: Role-specific information
 */

import { Briefcase, Users, AlertCircle } from 'lucide-react'
import type { RoleDetailsStepProps } from '../userFormTypes'

export function RoleDetailsStep({
  register,
  errors,
  selectedRole,
  autoGenerate,
  watchedValues,
  departments,
  designations,
  employees,
  isLoadingData,
}: RoleDetailsStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {(selectedRole === 'school_staff' || selectedRole === 'school_admin' || selectedRole === 'counsellor' || selectedRole === 'clerk' || selectedRole === 'accountant' || selectedRole === 'nurse') && (
        <>
          <div className="flex items-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg">
            <Briefcase className="w-5 h-5" />
            <span className="text-sm font-medium">
              {selectedRole === 'school_admin' ? 'Admin Information' : 'Staff Information'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Employee ID - Required for auto-generate */}
            <div>
              <label htmlFor="employee_id" className="block text-sm font-medium text-foreground mb-1.5">
                Employee ID {autoGenerate && <span className="text-destructive">*</span>}
              </label>
              <input
                type="text"
                id="employee_id"
                {...register('employee_id')}
                className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                  errors.employee_id ? 'border-destructive' : 'border-input'
                }`}
                placeholder="e.g., EMP001"
              />
              {errors.employee_id && (
                <p className="mt-1 text-sm text-destructive">{errors.employee_id.message}</p>
              )}
              {autoGenerate && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Username will be: <code className="bg-muted px-1 rounded">staff_{watchedValues.employee_id?.toLowerCase() || 'emp001'}</code>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="department" className="block text-sm font-medium text-foreground mb-1.5">
                Department
              </label>
              <select
                id="department"
                {...register('department')}
                disabled={isLoadingData}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50"
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
              {isLoadingData && (
                <p className="mt-1 text-xs text-muted-foreground">Loading departments...</p>
              )}
            </div>

            <div>
              <label htmlFor="designation" className="block text-sm font-medium text-foreground mb-1.5">
                Designation
              </label>
              <select
                id="designation"
                {...register('designation')}
                disabled={isLoadingData}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50"
              >
                <option value="">Select Designation</option>
                {designations.map((desg) => (
                  <option key={desg.id} value={desg.id}>
                    {desg.name}
                  </option>
                ))}
              </select>
              {isLoadingData && (
                <p className="mt-1 text-xs text-muted-foreground">Loading designations...</p>
              )}
            </div>

            <div>
              <label htmlFor="reports_to" className="block text-sm font-medium text-foreground mb-1.5">
                Reports To (Supervisor)
              </label>
              <select
                id="reports_to"
                {...register('reports_to')}
                disabled={isLoadingData}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all disabled:opacity-50"
              >
                <option value="">Select Supervisor</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.designation_name || 'Staff'})
                  </option>
                ))}
              </select>
              {isLoadingData && (
                <p className="mt-1 text-xs text-muted-foreground">Loading employees...</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Optional: Select a supervisor for reporting structure
              </p>
            </div>
          </div>

          {selectedRole === 'school_admin' && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-amber-800">Admin Account</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    This user will have full administrative access to manage the school.
                    Ensure this is the intended user before proceeding.
                  </p>
                </div>
              </div>
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            You can create a full employee profile with reporting structure after creating this user.
          </p>
        </>
      )}

      {selectedRole === 'parent' && (
        <>
          <div className="flex items-center gap-2 p-3 bg-purple-50 text-purple-700 rounded-lg">
            <Users className="w-5 h-5" />
            <span className="text-sm font-medium">Parent Information</span>
          </div>

          {autoGenerate && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-amber-800">Phone Number Required</h4>
                  <p className="text-sm text-amber-700 mt-1">
                    For auto-generated credentials, a phone number is required. Please ensure it was entered in Step 1.
                  </p>
                  {watchedValues.phone ? (
                    <p className="text-sm text-amber-700 mt-2">
                      Username will be: <code className="bg-amber-100 px-1 rounded">parent_{watchedValues.phone.replace(/\D/g, '').slice(-10)}</code>
                    </p>
                  ) : (
                    <p className="text-sm text-red-600 mt-2 font-medium">
                      No phone number provided. Please go back to Step 1.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-lg">
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-purple-800">Parent Account</h4>
                <p className="text-sm text-purple-700 mt-1">
                  After creating this account, you can link children (students) from the parent's profile page.
                  The parent will receive access to their children's academic information.
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Account Status */}
      <div className="pt-4 border-t border-border">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            {...register('is_active')}
            className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
          />
          <div>
            <span className="text-sm font-medium text-foreground">Active Account</span>
            <p className="text-xs text-muted-foreground">User can log in immediately after creation</p>
          </div>
        </label>
      </div>
    </div>
  )
}
