import { ThemePreset } from './types'

export const themePresets: ThemePreset[] = [
  {
    id: 'default',
    name: 'Navy Blue',
    description: 'Professional navy blue theme with complementary accents',
    theme: {
      colors: {
        primary: '#1e3a8a',        // Navy blue
        secondary: '#64748b',      // Neutral gray
        accent: '#3b82f6',         // Lighter blue accent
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
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    description: 'Professional blue theme for academic institutions',
    theme: {
      colors: {
        primary: '#3b82f6',
        secondary: '#6b7280',
        accent: '#0ea5e9',
        success: '#059669',
        warning: '#d97706',
        destructive: '#dc2626',
        background: '#ffffff',
        foreground: '#0f172a',
        muted: '#f1f5f9',
        mutedForeground: '#64748b',
        card: '#ffffff',
        cardForeground: '#0f172a',
        border: '#e2e8f0',
      }
    }
  },
  {
    id: 'forest-green',
    name: 'Forest Green',
    description: 'Natural green theme promoting growth and learning',
    theme: {
      colors: {
        primary: '#059669',
        secondary: '#6b7280',
        accent: '#10b981',
        success: '#16a34a',
        warning: '#ca8a04',
        destructive: '#dc2626',
        background: '#ffffff',
        foreground: '#0f172a',
        muted: '#f1f5f9',
        mutedForeground: '#64748b',
        card: '#ffffff',
        cardForeground: '#0f172a',
        border: '#e2e8f0',
      }
    }
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    description: 'Elegant purple theme for prestigious institutions',
    theme: {
      colors: {
        primary: '#7c3aed',
        secondary: '#64748b',
        accent: '#8b5cf6',
        success: '#059669',
        warning: '#d97706',
        destructive: '#dc2626',
        background: '#ffffff',
        foreground: '#0f172a',
        muted: '#f1f5f9',
        mutedForeground: '#64748b',
        card: '#ffffff',
        cardForeground: '#0f172a',
        border: '#e2e8f0',
      }
    }
  },
  {
    id: 'crimson-red',
    name: 'Crimson Red',
    description: 'Bold red theme for dynamic educational environments',
    theme: {
      colors: {
        primary: '#dc2626',
        secondary: '#6b7280',
        accent: '#ef4444',
        success: '#059669',
        warning: '#d97706',
        destructive: '#b91c1c',
        background: '#ffffff',
        foreground: '#0f172a',
        muted: '#f1f5f9',
        mutedForeground: '#64748b',
        card: '#ffffff',
        cardForeground: '#0f172a',
        border: '#e2e8f0',
      }
    }
  },
  {
    id: 'sunset-orange',
    name: 'Sunset Orange',
    description: 'Energetic orange theme inspiring creativity',
    theme: {
      colors: {
        primary: '#ea580c',
        secondary: '#64748b',
        accent: '#f97316',
        success: '#059669',
        warning: '#d97706',
        destructive: '#dc2626',
        background: '#ffffff',
        foreground: '#0f172a',
        muted: '#f1f5f9',
        mutedForeground: '#64748b',
        card: '#ffffff',
        cardForeground: '#0f172a',
        border: '#e2e8f0',
      }
    }
  }
]

export const getPresetById = (id: string): ThemePreset | undefined => {
  return themePresets.find(preset => preset.id === id)
}

export const getDefaultPreset = (): ThemePreset => {
  return themePresets[0] as ThemePreset
}