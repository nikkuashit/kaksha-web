# 🎨 Theme System Usage Guide

## Quick Start

Your theme system is now fully implemented! Here's how to use it:

### 1. **Automatic Theme Loading**
```typescript
// In your routes (already implemented in index.tsx)
import { useSchoolTheme } from '@/hooks/useSchoolTheme'

function HomePage() {
  const { data: schoolData } = useSchoolData('stvincentpallotti')
  useSchoolTheme(schoolData) // Automatically applies school colors!

  return <HomeTemplate data={schoolData} />
}
```

### 2. **Light/Dark Mode Toggle**
```typescript
// Already added to your homepage
import { ThemeToggle } from '@/components/atoms/ThemeToggle'

<ThemeToggle /> // Simple toggle button
// or
<ThemeToggleDropdown /> // Dropdown with all options
```

### 3. **Theme Customizer** (Development Only)
```typescript
import { ThemeCustomizer } from '@/components/organisms/ThemeCustomizer'

// Shows only in development mode
{process.env.NODE_ENV === 'development' && <ThemeCustomizer />}
```

### 4. **Using Custom Theme Hook**
```typescript
import { useCustomTheme } from '@/lib/theme/ThemeProvider'

function MyComponent() {
  const { customTheme, setCustomTheme, applyPreset } = useCustomTheme()

  // Change primary color
  const changePrimary = () => {
    setCustomTheme({
      colors: { primary: '#3b82f6' }
    })
  }

  // Apply preset theme
  const applyBlueTheme = () => {
    applyPreset('ocean-blue')
  }
}
```

## 🎯 Available Features

### **Preset Themes** (6 Built-in)
- **School Gold** - `#f8b944` (default)
- **Ocean Blue** - `#3b82f6`
- **Forest Green** - `#059669`
- **Royal Purple** - `#7c3aed`
- **Crimson Red** - `#dc2626`
- **Sunset Orange** - `#ea580c`

### **School-Specific Themes**
Your existing school JSON files work automatically:

```json
{
  "config": {
    "theme": {
      "primaryColor": "#3b82f6",
      "secondaryColor": "#64748b",
      "accentColor": "#0ea5e9"
    }
  }
}
```

### **Theme Customization Options**
- ✅ **Colors**: Primary, Secondary, Accent, Success, Warning, Destructive
- ✅ **Border Radius**: Small, Medium, Large, Extra Large
- ✅ **Spacing**: Adjustable scale factor
- ✅ **Typography**: Font family and sizes
- ✅ **Light/Dark variants**: Automatic generation

### **Theme Persistence**
- ✅ Per-school theme storage in localStorage
- ✅ Import/Export theme configurations
- ✅ Reset to defaults

## 🚀 Testing Your Themes

1. **Start your dev server**:
   ```bash
   yarn dev
   ```

2. **Test Light/Dark Toggle**:
   - Look for sun/moon icon in top-right corner
   - Click to cycle: Light → Dark → System

3. **Test Theme Customizer**:
   - Look for gear (⚙️) icon in bottom-right
   - Only appears in development mode
   - Change colors with color picker
   - Apply preset themes
   - Export/import configurations

4. **Test School-Specific Themes**:
   - Modify your `stvincentpallottikorba.json`
   - Add/change `theme.primaryColor`
   - Reload page to see auto-applied colors

## 🎨 CSS Variables Available

Your themes automatically create these CSS variables:

```css
/* Main colors */
--color-primary
--color-secondary
--color-accent
--color-success
--color-warning
--color-destructive

/* Color shades (for primary, secondary, accent) */
--color-primary-50    /* Very light */
--color-primary-100
--color-primary-200
/* ... */
--color-primary-900
--color-primary-950   /* Very dark */

/* Layout */
--radius-sm
--radius-md
--radius-lg
--radius-xl
--spacing-scale

/* Typography */
--font-family
--font-size-xs
--font-size-sm
/* ... */
```

## 🔧 Advanced Usage

### **Create Custom Presets**
```typescript
// Add to src/lib/theme/presets.ts
{
  id: 'my-school',
  name: 'My School Theme',
  description: 'Custom theme for my school',
  theme: {
    colors: {
      primary: '#your-color',
      secondary: '#another-color',
      accent: '#accent-color'
    }
  }
}
```

### **Programmatic Theme Changes**
```typescript
import { useCustomTheme } from '@/lib/theme/ThemeProvider'

function AdminPanel() {
  const { setCustomTheme, exportTheme, importTheme } = useCustomTheme()

  const saveSchoolTheme = async (schoolId: string, theme: Partial<CustomTheme>) => {
    // Save to your backend
    await api.saveSchoolTheme(schoolId, theme)

    // Apply locally
    setCustomTheme(theme)
  }
}
```

## 🎉 You're Ready!

Your theme system is now fully functional with:
- ✅ Real-time theme switching
- ✅ School-specific automatic loading
- ✅ Visual theme customizer
- ✅ Preset themes
- ✅ Light/dark mode
- ✅ Theme persistence
- ✅ Import/export functionality

The error has been fixed and everything should work smoothly with `color2k`!