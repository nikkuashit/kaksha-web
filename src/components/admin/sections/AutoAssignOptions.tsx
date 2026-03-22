/**
 * AutoAssignOptions - Split button: quick auto-assign + gear icon for constraint picker
 */

import { useState } from 'react'
import { Wand2, Settings2 } from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import type { AutoAssignConstraints, GenderMode, GenderPriority, SortBy } from '@/services/api/academicsApi'

interface AutoAssignOptionsProps {
  disabled: boolean
  isPending: boolean
  onAssign: (constraints?: AutoAssignConstraints) => void
}

const GENDER_MODE_OPTIONS: { value: GenderMode; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'same_gender_desk', label: 'Same Gender per Desk' },
  { value: 'gender_columns', label: 'Gender Columns' },
  { value: 'alternating_rows', label: 'Alternating Rows' },
]

const GENDER_PRIORITY_OPTIONS: { value: GenderPriority; label: string }[] = [
  { value: 'female_first', label: 'Female First' },
  { value: 'male_first', label: 'Male First' },
]

const SORT_BY_OPTIONS: { value: SortBy; label: string }[] = [
  { value: 'roll_number', label: 'Roll Number' },
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'random', label: 'Random' },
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

  return (
    <div className="flex items-center">
      {/* Quick assign button */}
      <button
        onClick={() => onAssign()}
        disabled={disabled || isPending}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-l-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Wand2 className="h-4 w-4" />
        Auto-Assign
      </button>

      {/* Options trigger */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            disabled={disabled || isPending}
            className="flex items-center px-2 py-2 text-sm font-medium text-white bg-blue-600 rounded-r-lg border-l border-blue-500 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72">
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-gray-900">Auto-Assign Options</h4>

            {/* Sort Order */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-600">Sort Order</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                {SORT_BY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Gender Seating */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-600">Gender Seating</label>
              <select
                value={genderMode}
                onChange={(e) => setGenderMode(e.target.value as GenderMode)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                {GENDER_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Gender Priority — only when gender mode is active */}
            {genderMode !== 'none' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-600">Gender Priority</label>
                <select
                  value={genderPriority}
                  onChange={(e) => setGenderPriority(e.target.value as GenderPriority)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  {GENDER_PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Apply button */}
            <button
              onClick={handleApply}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <Wand2 className="h-4 w-4" />
              Apply Auto-Assign
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
