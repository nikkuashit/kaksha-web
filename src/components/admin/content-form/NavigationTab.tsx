import type { NavigationTabProps } from './types'

export function NavigationTab({ formData, setFormData, saving, parentOptions }: NavigationTabProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">URL Path *</label>
        <input
          type="text"
          value={formData.href}
          onChange={(e) => setFormData(prev => ({ ...prev, href: e.target.value }))}
          required
          disabled={saving}
          className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          placeholder="/about-us"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Parent Menu</label>
        <select
          value={formData.parent}
          onChange={(e) => setFormData(prev => ({ ...prev, parent: e.target.value }))}
          disabled={saving}
          className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="">None (Top Level)</option>
          {parentOptions.map(option => (
            <option key={option.id} value={option.id}>{option.title}</option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-medium text-foreground">Display Options</h4>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="showInNavigation"
            checked={formData.showInNavigation}
            onChange={(e) => setFormData(prev => ({ ...prev, showInNavigation: e.target.checked }))}
            disabled={saving}
            className="w-4 h-4 rounded border-border text-primary"
          />
          <label htmlFor="showInNavigation" className="text-sm text-foreground">Show in navigation menu</label>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="showInFooter"
            checked={formData.showInFooter}
            onChange={(e) => setFormData(prev => ({ ...prev, showInFooter: e.target.checked }))}
            disabled={saving}
            className="w-4 h-4 rounded border-border text-primary"
          />
          <label htmlFor="showInFooter" className="text-sm text-foreground">Show in footer</label>
        </div>
      </div>
    </>
  )
}
