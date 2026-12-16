/**
 * TabNav - Reusable tab navigation component
 * Provides consistent tab styling across the application
 */

import { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface Tab {
  id: string
  label: string
  icon?: LucideIcon
  count?: number
}

export interface TabNavProps {
  tabs: Tab[]
  activeTab: string
  onChange: (tabId: string) => void
  variant?: 'underline' | 'pills'
  accentColor?: string
  className?: string
}

export function TabNav({
  tabs,
  activeTab,
  onChange,
  variant = 'underline',
  accentColor = 'primary',
  className,
}: TabNavProps) {
  const accentClasses = {
    primary: {
      active: 'border-primary text-primary',
      pill: 'bg-primary text-primary-foreground',
    },
    emerald: {
      active: 'border-emerald-600 text-emerald-600',
      pill: 'bg-emerald-600 text-white',
    },
    blue: {
      active: 'border-blue-600 text-blue-600',
      pill: 'bg-blue-600 text-white',
    },
  }

  const accent = accentClasses[accentColor as keyof typeof accentClasses] || accentClasses.primary

  if (variant === 'pills') {
    return (
      <div className={cn('flex gap-2', className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? accent.pill
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {Icon && <Icon className="w-4 h-4" />}
              {tab.label}
              {tab.count !== undefined && (
                <span className={cn(
                  'px-1.5 py-0.5 text-xs rounded',
                  isActive ? 'bg-white/20' : 'bg-muted'
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('border-b border-border', className)}>
      <nav className="flex gap-4">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                'pb-3 px-1 text-sm font-medium border-b-2 transition-colors',
                isActive
                  ? accent.active
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <div className="flex items-center gap-2">
                {Icon && <Icon className="w-4 h-4" />}
                {tab.label}
                {tab.count !== undefined && (
                  <span className="text-xs">({tab.count})</span>
                )}
              </div>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
