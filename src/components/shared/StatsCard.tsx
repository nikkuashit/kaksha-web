/**
 * StatsCard - Reusable stats/summary card component
 * Used for displaying metrics with icons
 */

import { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export type StatsCardVariant = 'default' | 'success' | 'info' | 'warning' | 'error'

const VARIANT_STYLES: Record<StatsCardVariant, { bg: string; icon: string }> = {
  default: { bg: 'bg-primary/10', icon: 'text-primary' },
  success: { bg: 'bg-green-100', icon: 'text-green-600' },
  info: { bg: 'bg-blue-100', icon: 'text-blue-600' },
  warning: { bg: 'bg-amber-100', icon: 'text-amber-600' },
  error: { bg: 'bg-red-100', icon: 'text-red-600' },
}

export interface StatsCardProps {
  icon: LucideIcon
  /** Colour preset for the icon; explicit iconBgColor / iconColor win over it. */
  variant?: StatsCardVariant
  iconBgColor?: string
  iconColor?: string
  value: string | number
  label: string
  /** Optional small caption under the label. */
  description?: string
  /** Show a placeholder instead of the value while data loads. */
  loading?: boolean
  valueColor?: string
  className?: string
}

export function StatsCard({
  icon: Icon,
  variant = 'default',
  iconBgColor = VARIANT_STYLES[variant].bg,
  iconColor = VARIANT_STYLES[variant].icon,
  value,
  label,
  description,
  loading = false,
  valueColor = 'text-foreground',
  className,
}: StatsCardProps) {
  return (
    <div className={cn('bg-white rounded-lg border border-border p-4', className)} aria-busy={loading || undefined}>
      <div className="flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', iconBgColor)}>
          <Icon className={cn('w-5 h-5', iconColor)} />
        </div>
        <div>
          {loading ? (
            <div className="h-8 w-12 rounded bg-muted animate-pulse" data-testid="stats-card-loading" />
          ) : (
            <p className={cn('text-2xl font-bold', valueColor)}>{value}</p>
          )}
          <p className="text-sm text-muted-foreground">{label}</p>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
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
