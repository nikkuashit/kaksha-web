import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useTheme as useNextTheme } from 'next-themes'
import { CustomTheme, SchoolThemeConfig } from './types'
import {
  applyThemeToCSS,
  getDefaultTheme,
  mergeThemes,
  saveThemeToStorage,
  loadThemeFromStorage
} from './utils'
import { getPresetById } from './presets'
import type { SchoolData } from '@/types/school.types'

interface ThemeContextType {
  // Next-themes functionality
  theme: string | undefined
  setTheme: (theme: string) => void
  systemTheme: string | undefined

  // Custom theme functionality
  customTheme: CustomTheme
  setCustomTheme: (theme: Partial<CustomTheme>) => void

  // School-specific functionality
  schoolId: string | null
  loadSchoolTheme: (schoolData: SchoolData) => void

  // Preset functionality
  currentPresetId: string | null
  applyPreset: (presetId: string) => void

  // Utility functions
  resetToDefaults: () => void
  exportTheme: () => string
  importTheme: (themeJson: string) => boolean
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: ReactNode
}

export function CustomThemeProvider({ children }: ThemeProviderProps) {
  // Next-themes hook for light/dark mode
  const { theme, setTheme, systemTheme } = useNextTheme()

  // Custom theme state
  const [customTheme, setCustomThemeState] = useState<CustomTheme>(getDefaultTheme())
  const [schoolId, setSchoolId] = useState<string | null>(null)
  const [currentPresetId, setCurrentPresetId] = useState<string | null>('default')

  // Initialize theme on mount
  useEffect(() => {
    // Apply default theme immediately on mount
    const defaultTheme = getDefaultTheme()
    applyThemeToCSS(defaultTheme)
    setCustomThemeState(defaultTheme)
  }, [])

  // Apply theme to CSS when customTheme changes
  useEffect(() => {
    applyThemeToCSS(customTheme)
  }, [customTheme])

  // Load saved theme when schoolId changes
  useEffect(() => {
    if (schoolId) {
      const savedTheme = loadThemeFromStorage(schoolId)
      if (savedTheme) {
        const mergedTheme = mergeThemes(getDefaultTheme(), savedTheme)
        setCustomThemeState(mergedTheme)
        setCurrentPresetId(null) // Custom theme, not a preset
      }
    }
  }, [schoolId])

  const setCustomTheme = (theme: Partial<CustomTheme>) => {
    const newTheme = mergeThemes(customTheme, theme)
    setCustomThemeState(newTheme)
    setCurrentPresetId(null) // Mark as custom when manually changed

    // Save to localStorage if we have a schoolId
    if (schoolId) {
      saveThemeToStorage(schoolId, theme)
    }
  }

  const loadSchoolTheme = (schoolData: SchoolData) => {
    const newSchoolId = schoolData.config.slug
    setSchoolId(newSchoolId)

    // Apply school's configured theme if available
    if (schoolData.config.theme) {
      const schoolTheme: Partial<CustomTheme> = {
        colors: {
          primary: schoolData.config.theme.primaryColor ?? '#3b82f6',
          secondary: schoolData.config.theme.secondaryColor ?? '#64748b',
          accent: schoolData.config.theme.accentColor ?? '#0ea5e9',
          success: '#10b981',
          warning: '#f59e0b',
          destructive: '#ef4444',
          background: '#ffffff',
          foreground: '#0f172a',
          muted: '#f1f5f9',
          mutedForeground: '#64748b',
          card: '#ffffff',
          cardForeground: '#0f172a',
          border: '#e2e8f0',
        }
      }

      const mergedTheme = mergeThemes(getDefaultTheme(), schoolTheme)
      setCustomThemeState(mergedTheme)
      setCurrentPresetId(null)
    }
  }

  const applyPreset = (presetId: string) => {
    const preset = getPresetById(presetId)
    if (preset) {
      const mergedTheme = mergeThemes(getDefaultTheme(), preset.theme)
      setCustomThemeState(mergedTheme)
      setCurrentPresetId(presetId)

      // Save preset application to storage
      if (schoolId) {
        saveThemeToStorage(schoolId, preset.theme)
      }
    }
  }

  const resetToDefaults = () => {
    const defaultTheme = getDefaultTheme()
    setCustomThemeState(defaultTheme)
    setCurrentPresetId('default')

    if (schoolId) {
      localStorage.removeItem(`school-theme-${schoolId}`)
    }
  }

  const exportTheme = (): string => {
    const exportData = {
      schoolId: schoolId ?? 'unknown',
      customTheme: customTheme ?? undefined,
      presetId: currentPresetId ?? undefined,
      lastModified: new Date().toISOString()
    }
    return JSON.stringify(exportData, null, 2)
  }

  const importTheme = (themeJson: string): boolean => {
    try {
      const imported: SchoolThemeConfig = JSON.parse(themeJson)

      if (imported.customTheme) {
        const mergedTheme = mergeThemes(getDefaultTheme(), imported.customTheme)
        setCustomThemeState(mergedTheme)
        setCurrentPresetId(imported.presetId ?? null)

        if (schoolId) {
          saveThemeToStorage(schoolId, imported.customTheme)
        }

        return true
      }
      return false
    } catch (error) {
      console.error('Error importing theme:', error)
      return false
    }
  }

  const contextValue: ThemeContextType = {
    // Next-themes
    theme,
    setTheme,
    systemTheme,

    // Custom theme
    customTheme,
    setCustomTheme,

    // School-specific
    schoolId,
    loadSchoolTheme,

    // Presets
    currentPresetId,
    applyPreset,

    // Utilities
    resetToDefaults,
    exportTheme,
    importTheme
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useCustomTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useCustomTheme must be used within a CustomThemeProvider')
  }
  return context
}