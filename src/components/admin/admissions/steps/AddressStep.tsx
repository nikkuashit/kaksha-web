/**
 * AddressStep - Step 3: Contact and address information
 */

import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { AdmissionFormData } from '../admissionTypes'

interface AddressStepProps {
  register: UseFormRegister<AdmissionFormData>
  errors?: FieldErrors<AdmissionFormData>
}

export function AddressStep({ register, errors = {} }: AddressStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-1.5">
            Phone Number <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            type="tel"
            id="phone"
            aria-invalid={!!errors.phone}
            {...register('phone')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="+91 9876543210"
          />
          {errors.phone && (
            <p role="alert" className="mt-1 text-sm text-destructive">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="address" className="block text-sm font-medium text-foreground mb-1.5">
          Address <span className="text-xs font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id="address"
            aria-invalid={!!errors.address}
            {...register('address')}
          rows={2}
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all resize-none"
          placeholder="Enter full address"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-foreground mb-1.5">
            City <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            type="text"
            id="city"
            aria-invalid={!!errors.city}
            {...register('city')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="City"
          />
        </div>

        <div>
          <label htmlFor="state" className="block text-sm font-medium text-foreground mb-1.5">
            State <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            type="text"
            id="state"
            aria-invalid={!!errors.state}
            {...register('state')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="State"
          />
        </div>

        <div>
          <label htmlFor="pincode" className="block text-sm font-medium text-foreground mb-1.5">
            PIN Code <span className="text-xs font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            type="text"
            id="pincode"
            aria-invalid={!!errors.pincode}
            {...register('pincode')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="123456"
          />
          {errors.pincode && (
            <p role="alert" className="mt-1 text-sm text-destructive">{errors.pincode.message}</p>
          )}
        </div>
      </div>
    </div>
  )
}
