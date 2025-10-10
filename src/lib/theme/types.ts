export interface CustomTheme {
  colors: {
    primary: string
    secondary: string
    accent: string
    success: string
    warning: string
    destructive: string
    background: string
    foreground: string
    muted: string
    mutedForeground: string
    card: string
    cardForeground: string
    border: string
  }
  spacing: {
    scale: number
  }
  radius: {
    sm: string
    md: string
    lg: string
    xl: string
  }
  typography: {
    fontFamily: string
    fontSize: {
      xs: string
      sm: string
      base: string
      lg: string
      xl: string
      '2xl': string
      '3xl': string
      '4xl': string
    }
  }
}

export interface ThemePreset {
  id: string
  name: string
  description: string
  theme: Partial<CustomTheme>
}

export interface SchoolThemeConfig {
  schoolId: string
  customTheme?: Partial<CustomTheme>
  presetId?: string
  lastModified: string
}