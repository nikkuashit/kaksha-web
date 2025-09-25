// Main theme exports for easy importing
export { CustomThemeProvider, useCustomTheme } from './ThemeProvider'
export { ThemeCustomizer } from '../../components/organisms/ThemeCustomizer'
export { ThemeToggle, ThemeToggleDropdown } from '../../components/atoms/ThemeToggle'
export { useSchoolTheme } from '../../hooks/useSchoolTheme'

// Types
export type { CustomTheme, ThemePreset, SchoolThemeConfig } from './types'

// Utilities
export {
  generateColorShades,
  generateComplementaryColors,
  applyThemeToCSS,
  getDefaultTheme,
  mergeThemes,
  isValidHexColor,
  getContrastColor,
  saveThemeToStorage,
  loadThemeFromStorage
} from './utils'

// Presets
export { themePresets, getPresetById, getDefaultPreset } from './presets'