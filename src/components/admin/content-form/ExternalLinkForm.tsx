import type { TabProps } from './types'

export function ExternalLinkForm({ formData, setFormData, saving }: TabProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">External URL *</label>
        <input
          type="url"
          value={formData.externalUrl}
          onChange={(e) => setFormData(prev => ({ ...prev, externalUrl: e.target.value }))}
          required
          disabled={saving}
          className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          placeholder="https://example.com"
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="openInNewTab"
          checked={formData.openInNewTab}
          onChange={(e) => setFormData(prev => ({ ...prev, openInNewTab: e.target.checked }))}
          disabled={saving}
          className="w-4 h-4 rounded border-border text-primary"
        />
        <label htmlFor="openInNewTab" className="text-sm text-foreground">Open in new tab</label>
      </div>
    </>
  )
}
