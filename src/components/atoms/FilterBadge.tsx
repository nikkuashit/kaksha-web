interface FilterBadgeProps {
  label: string
  active: boolean
  onClick: () => void
}

export function FilterBadge({ label, active, onClick }: FilterBadgeProps) {
  return (
    <div
      className={`flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 cursor-pointer transition-colors ${
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-secondary text-secondary-foreground hover:bg-accent'
      }`}
      onClick={onClick}
    >
      <p className="text-sm font-medium leading-normal">{label}</p>
    </div>
  )
}