/**
 * AddressStep - Step 3: Contact and address information
 */

import type { UseFormRegister } from 'react-hook-form'
import type { AdmissionFormData } from '../admissionTypes'

interface AddressStepProps {
  register: UseFormRegister<AdmissionFormData>
}

export function AddressStep({ register }: AddressStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Phone Number
          </label>
          <input
            type="tel"
            {...register('phone')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="+91 9876543210"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-1.5">
          Address
        </label>
        <textarea
          {...register('address')}
          rows={2}
          className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all resize-none"
          placeholder="Enter full address"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            City
          </label>
          <input
            type="text"
            {...register('city')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="City"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            State
          </label>
          <input
            type="text"
            {...register('state')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="State"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            PIN Code
          </label>
          <input
            type="text"
            {...register('pincode')}
            className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
            placeholder="123456"
          />
        </div>
      </div>
    </div>
  )
}
