import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useTheme as useNextTheme } from 'next-themes'
import { CustomTheme, SchoolThemeConfig } from './types'
import {
  applyThemeToCSS,
  getDefaultTheme,
  mergeThemes,
  withoutSurfaces,
  saveThemeToStorage,
  loadThemeFromStorage
} from './utils'
import { getPresetById } from './presets'

interface ThemeContextType {
  // Next-themes functionality
  theme: string | undefined
  setTheme: (theme: string) => void
  systemTheme: string | undefined

  // Custom theme functionality
  customTheme: CustomTheme
  setCustomTheme: (theme: Partial<CustomTheme>) => void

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
  const [currentPresetId, setCurrentPresetId] = useState<string | null>('default')
  const [isInitialized, setIsInitialized] = useState(false)

  // Initialize theme on mount - load from storage or use defaults
  useEffect(() => {
    const savedTheme = loadThemeFromStorage()
    if (savedTheme) {
      const mergedTheme = mergeThemes(getDefaultTheme(), withoutSurfaces(savedTheme))
      setCustomThemeState(mergedTheme)
      setCurrentPresetId(null) // Custom theme, not a preset
    } else {
      const defaultTheme = getDefaultTheme()
      setCustomThemeState(defaultTheme)
    }
    setIsInitialized(true)
  }, [])

  // Apply theme to CSS when customTheme changes (after initialization)
  useEffect(() => {
    if (isInitialized) {
      applyThemeToCSS(customTheme)
    }
  }, [customTheme, isInitialized])

  const setCustomTheme = (theme: Partial<CustomTheme>) => {
    const newTheme = mergeThemes(customTheme, theme)
    setCustomThemeState(newTheme)
    setCurrentPresetId(null) // Mark as custom when manually changed

    // Save to localStorage
    saveThemeToStorage(theme)
  }

  const applyPreset = (presetId: string) => {
    const preset = getPresetById(presetId)
    if (preset) {
      const mergedTheme = mergeThemes(getDefaultTheme(), preset.theme)
      setCustomThemeState(mergedTheme)
      setCurrentPresetId(presetId)

      // Save preset application to storage
      saveThemeToStorage(preset.theme)
    }
  }

  const resetToDefaults = () => {
    const defaultTheme = getDefaultTheme()
    setCustomThemeState(defaultTheme)
    setCurrentPresetId('default')
    localStorage.removeItem('school-theme')
  }

  const exportTheme = (): string => {
    const exportData = {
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
        const mergedTheme = mergeThemes(getDefaultTheme(), withoutSurfaces(imported.customTheme))
        setCustomThemeState(mergedTheme)
        setCurrentPresetId(imported.presetId ?? null)
        saveThemeToStorage(imported.customTheme)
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

// eslint-disable-next-line react-refresh/only-export-components
export function useCustomTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useCustomTheme must be used within a CustomThemeProvider')
  }
  return context
}