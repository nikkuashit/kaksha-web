import { useSchoolTheme } from '../../lib/schoolTheme'

/** Renders nothing; keeps the page in the current school's theme colour (see lib/schoolTheme.ts). */
export function SchoolThemeSync() {
  useSchoolTheme()
  return null
}
