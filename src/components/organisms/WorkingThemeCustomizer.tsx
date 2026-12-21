import { useState } from 'react'
import { Settings, X, Palette } from 'lucide-react'
import { useCustomTheme } from '../../lib/theme/ThemeProvider'

export function WorkingThemeCustomizer() {
  const { customTheme, setCustomTheme, resetToDefaults } = useCustomTheme()
  const [isOpen, setIsOpen] = useState(false)

  const updateColor = (colorKey: string, value: string) => {
    if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value)) {
      setCustomTheme({
        colors: {
          ...customTheme.colors,
          [colorKey]: value
        }
      })
    }
  }

  const presetColors = [
    { name: 'Navy Blue', primary: '#1e3a8a' },
    { name: 'Ocean Blue', primary: '#3b82f6' },
    { name: 'Forest Green', primary: '#059669' },
    { name: 'Purple', primary: '#7c3aed' },
    { name: 'Red', primary: '#dc2626' },
    { name: 'Orange', primary: '#ea580c' },
  ]

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 p-4 bg-blue-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110"
        title="Customize Theme"
      >
        <Settings size={20} />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-300 rounded-lg shadow-2xl max-w-2xl w-full max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Palette className="text-blue-600" size={24} />
            <h2 className="text-2xl font-bold">Theme Customizer</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetToDefaults}
              className="px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              title="Reset to Defaults"
            >
              Reset
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-gray-100 rounded-md transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[calc(90dvh-80px)] p-6">
          {/* Quick Presets */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4">Quick Presets</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {presetColors.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => updateColor('primary', preset.primary)}
                  className="p-3 text-left border-2 rounded-lg transition-all hover:shadow-md border-gray-200 hover:border-blue-300"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <span className="font-medium text-sm">{preset.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Color Customization */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Custom Colors</h3>
            <div className="space-y-4">
              {['primary', 'secondary', 'accent'].map((colorKey) => {
                const currentValue = customTheme.colors[colorKey as keyof typeof customTheme.colors]

                return (
                  <div key={colorKey} className="space-y-2">
                    <label className="block text-sm font-medium capitalize">
                      {colorKey}
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={currentValue}
                        onChange={(e) => updateColor(colorKey, e.target.value)}
                        className="w-12 h-10 rounded border border-gray-300"
                      />
                      <input
                        type="text"
                        value={currentValue}
                        onChange={(e) => updateColor(colorKey, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm font-mono"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}