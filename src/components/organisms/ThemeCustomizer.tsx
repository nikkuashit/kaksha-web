import { schoolTodayIso } from '@/lib/locale'
import { useState } from 'react'
import { HexColorPicker } from 'react-colorful'
import { Settings, X, Download, Upload, RotateCcw, Palette } from 'lucide-react'
import { toast } from 'sonner'
import { useCustomTheme } from '@/lib/theme/ThemeProvider'
import { themePresets } from '@/lib/theme/presets'
import { isValidHexColor } from '@/lib/theme/utils'

export function ThemeCustomizer() {
  const {
    customTheme,
    setCustomTheme,
    currentPresetId,
    applyPreset,
    resetToDefaults,
    exportTheme,
    importTheme
  } = useCustomTheme()

  const [isOpen, setIsOpen] = useState(false)
  const [activeColorPicker, setActiveColorPicker] = useState<string | null>(null)
  const [importText, setImportText] = useState('')

  const updateColor = (colorKey: string, value: string) => {
    if (isValidHexColor(value)) {
      setCustomTheme({
        colors: {
          ...customTheme.colors,
          [colorKey]: value
        }
      })
    }
  }

  const updateRadius = (key: string, value: string) => {
    setCustomTheme({
      radius: {
        ...customTheme.radius,
        [key]: value
      }
    })
  }

  const updateSpacing = (scale: number) => {
    setCustomTheme({
      spacing: {
        scale
      }
    })
  }

  const handleExport = () => {
    const themeData = exportTheme()
    const blob = new Blob([themeData], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `school-theme-${schoolTodayIso()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    if (importText.trim()) {
      const success = importTheme(importText)
      if (success) {
        setImportText('')
        toast.success('Theme imported successfully!')
      } else {
        toast.error('Invalid theme format. Please check your JSON.')
      }
    }
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 p-4 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110"
        title="Customize Theme"
      >
        <Settings size={20} />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-background border border-border rounded-lg shadow-2xl max-w-4xl w-full max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <Palette className="text-primary" size={24} />
            <h2 className="text-2xl font-bold">Theme Customizer</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="p-2 hover:bg-muted rounded-md transition-colors"
              title="Export Theme"
            >
              <Download size={20} />
            </button>
            <button
              onClick={resetToDefaults}
              className="p-2 hover:bg-muted rounded-md transition-colors"
              title="Reset to Defaults"
            >
              <RotateCcw size={20} />
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-muted rounded-md transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[calc(90dvh-80px)]">
          <div className="p-6 space-y-8">
            {/* Theme Presets */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Theme Presets</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {themePresets.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => applyPreset(preset.id)}
                    className={`p-4 text-left border-2 rounded-lg transition-all hover:shadow-md ${
                      currentPresetId === preset.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: preset.theme.colors?.primary || '#f8b944' }}
                      />
                      <span className="font-medium">{preset.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{preset.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Color Customization */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Colors</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Object.entries(customTheme.colors).map(([key, value]) => {
                  const isMainColor = ['primary', 'secondary', 'accent', 'success', 'warning', 'destructive'].includes(key)

                  if (!isMainColor) {return null}

                  return (
                    <div key={key} className="space-y-2">
                      <label className="block text-sm font-medium capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </label>
                      <div className="relative">
                        <button
                          onClick={() => setActiveColorPicker(activeColorPicker === key ? null : key)}
                          className="w-full h-10 rounded-md border border-border flex items-center gap-3 px-3 hover:border-primary/50 transition-colors"
                        >
                          <div
                            className="w-6 h-6 rounded border"
                            style={{ backgroundColor: value }}
                          />
                          <span className="text-sm font-mono">{value}</span>
                        </button>

                        {activeColorPicker === key && (
                          <div className="absolute top-full left-0 z-10 mt-2 p-4 bg-background border border-border rounded-lg shadow-xl">
                            <HexColorPicker
                              color={value}
                              onChange={(color) => updateColor(key, color)}
                            />
                            <div className="mt-3 flex gap-2">
                              <input
                                type="text"
                                value={value}
                                onChange={(e) => updateColor(key, e.target.value)}
                                className="flex-1 px-2 py-1 text-sm border border-border rounded font-mono"
                                placeholder="#000000"
                              />
                              <button
                                onClick={() => setActiveColorPicker(null)}
                                className="px-3 py-1 bg-primary text-primary-foreground text-sm rounded hover:opacity-90"
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Border Radius */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Border Radius</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(customTheme.radius).map(([key, value]) => (
                  <div key={key} className="space-y-2">
                    <label className="block text-sm font-medium capitalize">{key}</label>
                    <input
                      type="text"
                      value={value}
                      onChange={(e) => updateRadius(key, e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-md text-sm font-mono"
                      placeholder="0.5rem"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Spacing Scale */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Spacing Scale</h3>
              <div className="space-y-2">
                <label className="block text-sm font-medium">Scale Factor</label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={customTheme.spacing.scale}
                    onChange={(e) => updateSpacing(parseFloat(e.target.value))}
                    className="flex-1"
                  />
                  <span className="text-sm font-mono min-w-[3rem]">
                    {customTheme.spacing.scale}x
                  </span>
                </div>
              </div>
            </div>

            {/* Import/Export */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Import/Export</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Import Theme JSON</label>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste theme JSON here..."
                    rows={4}
                    className="w-full px-3 py-2 border border-border rounded-md text-sm font-mono resize-none"
                  />
                  <button
                    onClick={handleImport}
                    disabled={!importText.trim()}
                    className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload size={16} className="inline mr-2" />
                    Import Theme
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}