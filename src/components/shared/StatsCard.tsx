/**
 * StatsCard - Reusable stats/summary card component
 * Used for displaying metrics with icons
 */

import { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface StatsCardProps {
  icon: LucideIcon
  iconBgColor?: string
  iconColor?: string
  value: string | number
  label: string
  valueColor?: string
  className?: string
}

export function StatsCard({
  icon: Icon,
  iconBgColor = 'bg-primary/10',
  iconColor = 'text-primary',
  value,
  label,
  valueColor = 'text-foreground',
  className,
}: StatsCardProps) {
  return (
    <div className={cn('bg-white rounded-lg border border-border p-4', className)}>
      <div className="flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', iconBgColor)}>
          <Icon className={cn('w-5 h-5', iconColor)} />
        </div>
        <div>
          <p className={cn('text-2xl font-bold', valueColor)}>{value}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  )
}

export interface StatsGridProps {
  children: React.ReactNode
  columns?: 2 | 3 | 4
  className?: string
}

export function StatsGrid({ children, columns = 4, className }: StatsGridProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-4',
  }

  return (
    <div className={cn('grid gap-4', gridCols[columns], className)}>
      {children}
    </div>
  )
}
