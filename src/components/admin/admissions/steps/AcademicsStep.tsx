/**
 * AcademicsStep - Step 2: Class and academic year selection
 */

import type { Control, FieldErrors } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import type { AdmissionFormData } from '../admissionTypes'
import type { Section, AcademicYear } from '../../../../services/api/academicsApi'

interface AcademicsStepProps {
  control: Control<AdmissionFormData>
  errors: FieldErrors<AdmissionFormData>
  sections: Section[]
  academicYears: AcademicYear[]
}

export function AcademicsStep({
  control,
  errors,
  sections,
  academicYears,
}: AcademicsStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <p className="text-sm text-green-800">
          <strong>Note:</strong> An admission number will be auto-generated.
          The student's username will be <code className="bg-green-100 px-1 rounded">student_[admission_number]</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Section <span className="text-destructive">*</span>
          </label>
          <Controller
            name="current_section"
            control={control}
            render={({ field }) => (
              <select
                {...field}
                value={field.value || ''}
                onChange={(e) => field.onChange(e.target.value || '')}
                className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                  errors.current_section ? 'border-destructive' : 'border-input'
                }`}
              >
                <option value="">Select section</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.full_name}
                  </option>
                ))}
              </select>
            )}
          />
          {errors.current_section && (
            <p className="mt-1 text-sm text-destructive">{errors.current_section.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Academic Year
          </label>
          <Controller
            name="academic_year"
            control={control}
            render={({ field }) => (
              <select
                {...field}
                value={field.value || ''}
                onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
              >
                <option value="">Select academic year</option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name} {year.is_current && '(Current)'}
                  </option>
                ))}
              </select>
            )}
          />
        </div>
      </div>
    </div>
  )
}
