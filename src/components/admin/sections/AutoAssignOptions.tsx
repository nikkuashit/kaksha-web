/**
 * AutoAssignOptions - Split button: quick auto-assign + gear icon for constraint picker
 * Fixes: loading state on Apply, aria-label on gear, description labels for modes
 */

import { useState } from 'react'
import { Wand2, Settings2, Loader2 } from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import type { AutoAssignConstraints, GenderMode, GenderPriority, SortBy } from '@/services/api/academicsApi'

interface AutoAssignOptionsProps {
  disabled: boolean
  isPending: boolean
  onAssign: (constraints?: AutoAssignConstraints) => void
}

const GENDER_MODE_OPTIONS: { value: GenderMode; label: string; description: string }[] = [
  { value: 'none', label: 'None', description: 'No gender-based seating rules' },
  { value: 'same_gender_desk', label: 'Same Gender per Desk', description: 'Each desk has only one gender' },
  { value: 'gender_columns', label: 'Gender Columns', description: 'Left columns vs right columns by gender' },
  { value: 'alternating_rows', label: 'Alternating Rows', description: 'Rows alternate between genders' },
]

const GENDER_PRIORITY_OPTIONS: { value: GenderPriority; label: string }[] = [
  { value: 'female_first', label: 'Female First' },
  { value: 'male_first', label: 'Male First' },
]

const SORT_BY_OPTIONS: { value: SortBy; label: string; description: string }[] = [
  { value: 'roll_number', label: 'Roll Number', description: 'Sorted by roll number (ascending)' },
  { value: 'alphabetical', label: 'Alphabetical', description: 'Sorted by student name (A-Z)' },
  { value: 'random', label: 'Random', description: 'Randomly shuffled each time' },
]

export function AutoAssignOptions({ disabled, isPending, onAssign }: AutoAssignOptionsProps) {
  const [open, setOpen] = useState(false)
  const [sortBy, setSortBy] = useState<SortBy>('roll_number')
  const [genderMode, setGenderMode] = useState<GenderMode>('none')
  const [genderPriority, setGenderPriority] = useState<GenderPriority>('female_first')

  const handleApply = () => {
    const constraints: AutoAssignConstraints = { sort_by: sortBy }
    if (genderMode !== 'none') {
      constraints.gender_mode = genderMode
      constraints.gender_priority = genderPriority
    }
    setOpen(false)
    onAssign(constraints)
  }

  // Description of current active gender mode for the popover
  const activeGenderDesc = GENDER_MODE_OPTIONS.find((o) => o.value === genderMode)?.description

  return (
    <div className="flex items-center">
      {/* Quick assign button */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => onAssign()}
            disabled={disabled || isPending}
            className="flex items-center gap-2 px-3 h-9 text-sm font-medium text-white bg-blue-600 rounded-l-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {isPending ? 'Assigning...' : 'Auto-Assign'}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          Quick assign with default settings (Roll Number order)
        </TooltipContent>
      </Tooltip>

      {/* Options trigger */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            disabled={disabled || isPending}
            aria-label="Auto-assign options"
            className="flex items-center px-2 h-9 text-sm font-medium text-white bg-blue-600 rounded-r-lg border-l border-blue-500 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-sm text-gray-900">Auto-Assign Options</h4>
              <p className="text-xs text-gray-500 mt-0.5">
                Configure how students are assigned to seats
              </p>
            </div>

            {/* Sort Order */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-700">Sort Order</label>
              <div className="space-y-1">
                {SORT_BY_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                      sortBy === opt.value
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-50 border border-transparent'
                    }`}
                  >
                    <input
                      type="radio"
                      name="sortBy"
                      value={opt.value}
                      checked={sortBy === opt.value}
                      onChange={() => setSortBy(opt.value)}
                      className="accent-blue-600"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">{opt.label}</span>
                      <p className="text-[11px] text-gray-500">{opt.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Gender Seating */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-700">Gender Seating</label>
              <select
                value={genderMode}
                onChange={(e) => setGenderMode(e.target.value as GenderMode)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                {GENDER_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {activeGenderDesc && genderMode !== 'none' && (
                <p className="text-[11px] text-blue-600 px-1">{activeGenderDesc}</p>
              )}
            </div>

            {/* Gender Priority — only when gender mode is active */}
            {genderMode !== 'none' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700">Gender Priority</label>
                <select
                  value={genderPriority}
                  onChange={(e) => setGenderPriority(e.target.value as GenderPriority)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  {GENDER_PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500 px-1">
                  Which gender fills front/left seats first
                </p>
              </div>
            )}

            {/* Apply button */}
            <button
              onClick={handleApply}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              {isPending ? 'Assigning...' : 'Apply & Auto-Assign'}
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
