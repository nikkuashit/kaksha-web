import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Sun, Moon, Monitor } from 'lucide-react'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-10 h-10 rounded-md border border-border bg-muted animate-pulse" />
    )
  }

  const themeOptions = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' }
  ]

  const currentTheme = themeOptions.find(option => option.value === theme) ?? themeOptions[0]
  const CurrentIcon = currentTheme?.icon ?? Sun

  return (
    <div className="relative group">
      <button
        onClick={() => {
          const currentIndex = themeOptions.findIndex(option => option.value === theme)
          const nextIndex = (currentIndex + 1) % themeOptions.length
          const nextOption = themeOptions[nextIndex]
          if (nextOption) {
            setTheme(nextOption.value)
          }
        }}
        className="w-10 h-10 rounded-md border border-border bg-background hover:bg-muted transition-colors flex items-center justify-center"
        title={`Switch to ${themeOptions[(themeOptions.findIndex(option => option.value === theme) + 1) % themeOptions.length]?.label ?? 'next'} theme`}
      >
        <CurrentIcon size={18} className="text-foreground" />
      </button>

      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-popover text-popover-foreground text-xs rounded border border-border opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
        Current: {currentTheme?.label ?? 'Unknown'}
      </div>
    </div>
  )
}

// Alternative dropdown version
export function ThemeToggleDropdown() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-10 h-10 rounded-md border border-border bg-muted animate-pulse" />
    )
  }

  const themeOptions = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' }
  ]

  const currentTheme = themeOptions.find(option => option.value === theme) ?? themeOptions[0]
  const CurrentIcon = currentTheme?.icon ?? Sun

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-10 h-10 rounded-md border border-border bg-background hover:bg-muted transition-colors flex items-center justify-center"
        title="Change theme"
      >
        <CurrentIcon size={18} className="text-foreground" />
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <div className="absolute top-full right-0 mt-2 py-2 bg-popover border border-border rounded-md shadow-lg z-20 min-w-[120px]">
            {themeOptions.map((option) => {
              const Icon = option.icon
              const isActive = theme === option.value

              return (
                <button
                  key={option.value}
                  onClick={() => {
                    setTheme(option.value)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted transition-colors ${
                    isActive ? 'bg-muted text-primary' : 'text-foreground'
                  }`}
                >
                  <Icon size={16} />
                  {option.label}
                  {isActive && (
                    <div className="ml-auto w-2 h-2 bg-primary rounded-full" />
                  )}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}