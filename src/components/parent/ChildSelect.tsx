import type { ChildInfo } from '../../types/parentDashboard.types'

interface ChildSelectProps {
  children: ChildInfo[]
  value: string
  onChange: (id: string) => void
}

/** Dropdown to choose a child; renders nothing when there is only one. */
export function ChildSelect({ children, value, onChange }: ChildSelectProps) {
  if (children.length < 2) {
    return null
  }
  return (
    <label className="flex items-center gap-2 text-sm">
      <span>Child</span>
      <select
        aria-label="Select child"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-gray-300 px-2 py-1"
      >
        {children.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  )
}
