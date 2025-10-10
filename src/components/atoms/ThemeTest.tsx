export function ThemeTest() {
  return (
    <div className="fixed top-20 right-4 z-50 p-4 bg-background border border-border rounded-lg shadow-lg max-w-xs">
      <h3 className="font-bold mb-3">Theme Test</h3>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-primary rounded"></div>
          <span className="text-sm">bg-primary</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-accent rounded"></div>
          <span className="text-sm">bg-accent</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-secondary rounded"></div>
          <span className="text-sm">bg-secondary</span>
        </div>

        <button className="w-full px-3 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors text-sm">
          Primary Button
        </button>

        <div className="text-xs text-muted-foreground mt-3">
          CSS Variables:
          <div>Primary: <span style={{ color: 'var(--color-primary)' }}>●</span></div>
          <div>Accent: <span style={{ color: 'var(--color-accent)' }}>●</span></div>
        </div>
      </div>
    </div>
  )
}