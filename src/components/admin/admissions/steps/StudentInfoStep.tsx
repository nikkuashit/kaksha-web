/**
 * StudentInfoStep - Step 1: Student personal information with photo upload
 */

import { Camera, X, Check, Upload } from 'lucide-react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { AdmissionFormData } from '../admissionTypes'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

interface StudentInfoStepProps {
  register: UseFormRegister<AdmissionFormData>
  errors: FieldErrors<AdmissionFormData>
  photoFile: File | null
  photoPreview: string | null
  onPhotoChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  onRemovePhoto: () => void
}

export function StudentInfoStep({
  register,
  errors,
  photoFile,
  photoPreview,
  onPhotoChange,
  onRemovePhoto,
}: StudentInfoStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Photo Upload Section */}
      <div className="flex items-start gap-6 pb-4 border-b border-border">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {photoPreview ? (
              <div className="relative w-32 h-32 rounded-lg overflow-hidden border-2 border-green-500 shadow-lg">
                <img
                  src={photoPreview}
                  alt="Student photo preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={onRemovePhoto}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="w-32 h-32 rounded-lg border-2 border-dashed border-input hover:border-green-400 bg-muted/50 flex flex-col items-center justify-center cursor-pointer transition-colors">
                <Camera className="w-8 h-8 text-muted-foreground mb-2" />
                <span className="text-xs text-muted-foreground text-center px-2">Click to upload photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={onPhotoChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>
          {!photoPreview && (
            <p className="text-xs text-muted-foreground text-center max-w-[140px]">
              JPEG/PNG, max 5MB
            </p>
          )}
        </div>
        <div className="flex-1 pt-2">
          <h4 className="font-medium text-foreground mb-1.5 flex items-center gap-2">
            <Upload className="w-4 h-4 text-green-600" />
            Student Photo
          </h4>
          <p className="text-sm text-muted-foreground">
            Upload a clear passport-sized photo. The photo will be submitted for approval after admission.
          </p>
          {photoFile && (
            <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
              <Check className="w-4 h-4" />
              Photo selected: {photoFile.name}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            First Name <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            {...register('first_name')}
            className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
              errors.first_name ? 'border-destructive' : 'border-input'
            }`}
            placeholder="Enter first name"
            autoFocus
          />
          {errors.first_name && (
            <p className="mt-1 text-sm text-destructive">{errors.first_name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Last Name <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            {...register('last_name')}
            className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
              errors.last_name ? 'border-destructive' : 'border-input'
            }`}
            placeholder="Enter last name"
          />
          {errors.last_name && (
            <p className="mt-1 text-sm text-destructive">{errors.last_name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Date of Birth
          </label>
          <input
            type="date"
            {...register('date_of_birth')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Gender
          </label>
          <select
            {...register('gender')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Blood Group
          </label>
          <select
            {...register('blood_group')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
          >
            <option value="">Select blood group</option>
            {BLOOD_GROUPS.map(bg => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            {...register('email')}
            className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
              errors.email ? 'border-destructive' : 'border-input'
            }`}
            placeholder="student@example.com"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>
      </div>
    </div>
  )
}
