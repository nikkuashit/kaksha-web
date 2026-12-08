/**
 * PageHeader - Reusable page header component
 * Provides consistent page header with title, description, and actions
 */

import { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface PageHeaderProps {
  title: string
  description?: string
  /** Optional icon shown before the title. */
  icon?: LucideIcon
  children?: ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  icon: Icon,
  children,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
          {Icon && <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-primary" aria-hidden="true" />}
          {title}
        </h1>
        {description && (
          <p className="text-sm sm:text-base text-muted-foreground mt-1">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-3">
          {children}
        </div>
      )}
    </div>
  )
}
