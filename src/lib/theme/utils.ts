import { darken, lighten, mix, saturate, desaturate, adjustHue, readableColor } from 'color2k'
import { CustomTheme } from './types'

export function generateColorShades(color: string): Record<string, string> {
  const white = '#ffffff'
  // const black = '#000000' // Unused but kept for potential future use

  return {
    '50': mix(color, white, 0.9),
    '100': mix(color, white, 0.8),
    '200': mix(color, white, 0.6),
    '300': mix(color, white, 0.4),
    '400': mix(color, white, 0.2),
    '500': color,
    '600': darken(color, 0.1),
    '700': darken(color, 0.2),
    '800': darken(color, 0.3),
    '900': darken(color, 0.4),
    '950': darken(color, 0.5),
  }
}

export function generateComplementaryColors(primaryColor: string): {
  secondary: string
  accent: string
  success: string
  warning: string
  destructive: string
} {
  return {
    secondary: lighten(desaturate(adjustHue(primaryColor, 180), 0.3), 0.1),
    accent: saturate(adjustHue(primaryColor, 30), 0.1),
    success: '#10b981', // Keep standard success color
    warning: '#f59e0b',  // Keep standard warning color
    destructive: '#ef4444' // Keep standard destructive color
  }
}

export function applyThemeToCSS(theme: Partial<CustomTheme>): void {
  const root = document.documentElement

  if (theme.colors) {
    Object.entries(theme.colors).forEach(([key, value]) => {
      if (value) {
        // Set the main color
        root.style.setProperty(`--color-${key}`, value)

        // Set foreground colors for main theme colors
        if (key === 'primary') {
          const contrastColor = getContrastColor(value)
          root.style.setProperty(`--color-primary-foreground`, contrastColor)
          root.style.setProperty(`--color-ring`, value) // For focus rings
        }
        if (key === 'accent') {
          root.style.setProperty(`--color-accent-foreground`, getContrastColor(value))
        }
        if (key === 'destructive') {
          root.style.setProperty(`--color-destructive-foreground`, '#ffffff')
        }
        if (key === 'success') {
          root.style.setProperty(`--color-success-foreground`, '#ffffff')
        }
        if (key === 'warning') {
          root.style.setProperty(`--color-warning-foreground`, getContrastColor(value))
        }

        // Generate shades for primary colors
        if (['primary', 'secondary', 'accent'].includes(key)) {
          const shades = generateColorShades(value)
          Object.entries(shades).forEach(([shade, color]) => {
            root.style.setProperty(`--color-${key}-${shade}`, color)
          })
        }
      }
    })
  }

  if (theme.spacing?.scale) {
    root.style.setProperty('--spacing-scale', theme.spacing.scale.toString())
  }

  if (theme.radius) {
    Object.entries(theme.radius).forEach(([key, value]) => {
      if (value) {
        root.style.setProperty(`--radius-${key}`, value)
      }
    })
    // Update main radius variable
    if (theme.radius.md) {
      root.style.setProperty('--radius', theme.radius.md)
    }
  }

  if (theme.typography?.fontFamily) {
    root.style.setProperty('--font-family', theme.typography.fontFamily)
  }

  if (theme.typography?.fontSize) {
    Object.entries(theme.typography.fontSize).forEach(([key, value]) => {
      if (value) {
        root.style.setProperty(`--font-size-${key}`, value)
      }
    })
  }
}

export function getDefaultTheme(): CustomTheme {
  return {
    colors: {
      primary: '#1e3a8a',        // Navy blue
      secondary: '#64748b',      // Neutral gray
      accent: '#3b82f6',         // Lighter blue accent
      success: '#10b981',
      warning: '#ef8936',        // Updated orange to complement navy
      destructive: '#ef4444',
      background: '#ffffff',
      foreground: '#0f172a',
      muted: '#f1f5f9',
      mutedForeground: '#64748b',
      card: '#ffffff',
      cardForeground: '#0f172a',
      border: '#e2e8f0',
    },
    spacing: {
      scale: 1
    },
    radius: {
      sm: '0.375rem',
      md: '0.5rem',
      lg: '0.75rem',
      xl: '1rem'
    },
    typography: {
      fontFamily: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: {
        xs: '0.75rem',
        sm: '0.875rem',
        base: '1rem',
        lg: '1.125rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem'
      }
    }
  }
}

export function mergeThemes(baseTheme: CustomTheme, override: Partial<CustomTheme>): CustomTheme {
  return {
    colors: { ...baseTheme.colors, ...override.colors },
    spacing: { ...baseTheme.spacing, ...override.spacing },
    radius: { ...baseTheme.radius, ...override.radius },
    typography: {
      ...baseTheme.typography,
      ...override.typography,
      fontSize: { ...baseTheme.typography.fontSize, ...override.typography?.fontSize }
    }
  }
}

export function isValidHexColor(color: string): boolean {
  try {
    // Basic hex color validation
    const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
    return hexPattern.test(color)
  } catch {
    return false
  }
}

export function getContrastColor(backgroundColor: string): string {
  // Use color2k's built-in readableColor function
  return readableColor(backgroundColor)
}

export function saveThemeToStorage(schoolId: string, theme: Partial<CustomTheme>): void {
  const key = `school-theme-${schoolId}`
  const data = {
    schoolId,
    customTheme: theme,
    lastModified: new Date().toISOString()
  }
  localStorage.setItem(key, JSON.stringify(data))
}

export function loadThemeFromStorage(schoolId: string): Partial<CustomTheme> | null {
  try {
    const key = `school-theme-${schoolId}`
    const stored = localStorage.getItem(key)
    if (stored) {
      const data = JSON.parse(stored)
      return data.customTheme
    }
  } catch (error) {
    console.error('Error loading theme from storage:', error)
  }
  return null
}