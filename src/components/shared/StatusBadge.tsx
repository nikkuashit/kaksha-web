/**
 * StatusBadge - Reusable status badge component
 * Provides consistent status styling across the application
 */

import { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export type StatusVariant = 'success' | 'warning' | 'error' | 'info' | 'default' | 'primary'

export interface StatusBadgeProps {
  variant?: StatusVariant
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
  size?: 'sm' | 'md'
}

const variantClasses: Record<StatusVariant, string> = {
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  error: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  default: 'bg-gray-100 text-gray-800',
  primary: 'bg-primary/10 text-primary',
}

const sizeClasses = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2 py-1 text-xs',
}

export function StatusBadge({
  variant = 'default',
  icon: Icon,
  children,
  className,
  size = 'md',
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium rounded',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {Icon && <Icon className="w-3 h-3" />}
      {children}
    </span>
  )
}

// Pre-configured Status Badges
export interface PresetBadgeProps {
  className?: string
  size?: 'sm' | 'md'
}

export function ActiveBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="success" size={size} className={className}>Active</StatusBadge>
}

export function InactiveBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="default" size={size} className={className}>Inactive</StatusBadge>
}

export function PendingBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="warning" size={size} className={className}>Pending</StatusBadge>
}

export function ApprovedBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="success" size={size} className={className}>Approved</StatusBadge>
}

export function RejectedBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="error" size={size} className={className}>Rejected</StatusBadge>
}

export function DraftBadge({ className, size }: PresetBadgeProps) {
  return <StatusBadge variant="default" size={size} className={className}>Draft</StatusBadge>
}
