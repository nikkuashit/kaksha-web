/**
 * ParentStep - Step 4: Parent/Guardian options
 */

import { UserPlus, Link2, X, Check, Search, Users, Loader2 } from 'lucide-react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { AdmissionFormData, ExistingParent } from '../admissionTypes'

interface ParentStepProps {
  register: UseFormRegister<AdmissionFormData>
  errors: FieldErrors<AdmissionFormData>
  parentOption: 'create' | 'link' | 'skip'
  // For linking existing parent
  parentSearchQuery: string
  setParentSearchQuery: (query: string) => void
  parentSearchResults: ExistingParent[]
  isSearchingParents: boolean
  selectedParent: ExistingParent | null
  onSelectParent: (parent: ExistingParent) => void
  onClearSelectedParent: () => void
}

export function ParentStep({
  register,
  errors,
  parentOption,
  parentSearchQuery,
  setParentSearchQuery,
  parentSearchResults,
  isSearchingParents,
  selectedParent,
  onSelectParent,
  onClearSelectedParent,
}: ParentStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Parent Option Selection */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Parent/Guardian Account
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label
            className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-green-400 ${
              parentOption === 'create'
                ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                : 'border-input'
            }`}
          >
            <input
              type="radio"
              {...register('parent_option')}
              value="create"
              className="sr-only"
            />
            <UserPlus className="w-8 h-8 text-green-600 mb-2" />
            <span className="font-medium text-sm">Create New</span>
            <span className="text-xs text-muted-foreground text-center mt-1">
              Create parent account
            </span>
            {parentOption === 'create' && (
              <Check className="absolute top-2 right-2 w-4 h-4 text-green-600" />
            )}
          </label>

          <label
            className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-blue-400 ${
              parentOption === 'link'
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                : 'border-input'
            }`}
          >
            <input
              type="radio"
              {...register('parent_option')}
              value="link"
              className="sr-only"
            />
            <Link2 className="w-8 h-8 text-blue-600 mb-2" />
            <span className="font-medium text-sm">Link Existing</span>
            <span className="text-xs text-muted-foreground text-center mt-1">
              Link to sibling's parent
            </span>
            {parentOption === 'link' && (
              <Check className="absolute top-2 right-2 w-4 h-4 text-blue-600" />
            )}
          </label>

          <label
            className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all hover:border-gray-400 ${
              parentOption === 'skip'
                ? 'border-gray-500 bg-gray-50 ring-2 ring-gray-200'
                : 'border-input'
            }`}
          >
            <input
              type="radio"
              {...register('parent_option')}
              value="skip"
              className="sr-only"
            />
            <X className="w-8 h-8 text-gray-500 mb-2" />
            <span className="font-medium text-sm">Skip</span>
            <span className="text-xs text-muted-foreground text-center mt-1">
              Add parent later
            </span>
            {parentOption === 'skip' && (
              <Check className="absolute top-2 right-2 w-4 h-4 text-gray-600" />
            )}
          </label>
        </div>
      </div>

      {/* Create New Parent Form */}
      {parentOption === 'create' && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg space-y-4">
          <h4 className="font-medium text-green-800 flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            New Parent/Guardian Details
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                First Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                {...register('parent_first_name')}
                className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                  errors.parent_first_name ? 'border-destructive' : 'border-input'
                }`}
                placeholder="Parent first name"
              />
              {errors.parent_first_name && (
                <p className="mt-1 text-sm text-destructive">{errors.parent_first_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Last Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                {...register('parent_last_name')}
                className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                  errors.parent_last_name ? 'border-destructive' : 'border-input'
                }`}
                placeholder="Parent last name"
              />
              {errors.parent_last_name && (
                <p className="mt-1 text-sm text-destructive">{errors.parent_last_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Phone Number <span className="text-destructive">*</span>
              </label>
              <input
                type="tel"
                {...register('parent_phone')}
                className={`w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all ${
                  errors.parent_phone ? 'border-destructive' : 'border-input'
                }`}
                placeholder="+91 9876543210"
              />
              {errors.parent_phone && (
                <p className="mt-1 text-sm text-destructive">{errors.parent_phone.message}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                Username: <code className="bg-green-100 px-1 rounded">parent_[phone]</code>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Relation
              </label>
              <select
                {...register('parent_relation')}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
              >
                <option value="">Select relation</option>
                <option value="father">Father</option>
                <option value="mother">Mother</option>
                <option value="guardian">Guardian</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                {...register('parent_email')}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                placeholder="parent@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Occupation
              </label>
              <input
                type="text"
                {...register('parent_occupation')}
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all"
                placeholder="e.g., Teacher, Engineer"
              />
            </div>
          </div>
        </div>
      )}

      {/* Link Existing Parent */}
      {parentOption === 'link' && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
          <h4 className="font-medium text-blue-800 flex items-center gap-2">
            <Link2 className="w-4 h-4" />
            Link to Existing Parent
          </h4>

          {selectedParent ? (
            <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{selectedParent.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedParent.phone} • {selectedParent.children_count} child(ren)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClearSelectedParent}
                className="p-2 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={parentSearchQuery}
                  onChange={(e) => setParentSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                  placeholder="Search by name or phone..."
                />
                {isSearchingParents && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                )}
              </div>

              {parentSearchResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {parentSearchResults.map((parent) => (
                    <button
                      key={parent.id}
                      type="button"
                      onClick={() => onSelectParent(parent)}
                      className="w-full flex items-center justify-between p-3 bg-white rounded-lg border border-input hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <Users className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm text-foreground">{parent.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {parent.phone} {parent.email && `• ${parent.email}`}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {parent.children_count} child(ren)
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {parentSearchQuery.length >= 2 && parentSearchResults.length === 0 && !isSearchingParents && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No parents found matching "{parentSearchQuery}"
                </p>
              )}
            </>
          )}

          {errors.existing_parent_id && (
            <p className="text-sm text-destructive">{errors.existing_parent_id.message}</p>
          )}
        </div>
      )}

      {/* Skip Info */}
      {parentOption === 'skip' && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-sm text-gray-600">
            No parent account will be created or linked. You can add parent information later from the student's profile.
          </p>
        </div>
      )}
    </div>
  )
}
