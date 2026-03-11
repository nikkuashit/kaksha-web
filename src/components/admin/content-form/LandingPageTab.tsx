import type { Section } from '../../../services/api/sectionsApi'
import type { TabProps } from './types'
import { SECTION_TYPES, WIDTH_OPTIONS } from './types'

export function LandingPageTab({ formData, setFormData, saving }: TabProps) {
  return (
    <>
      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
        <h4 className="text-sm font-medium text-primary mb-2">Landing Page Settings</h4>
        <p className="text-xs text-muted-foreground">
          Configure how this page appears on the landing page. Enable "Show in Landing Page" to include this page's content as a section on the home page.
        </p>
      </div>

      {/* Show in Landing Page */}
      <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
        <input
          type="checkbox"
          id="showInLandingPage"
          checked={formData.showInLandingPage}
          onChange={(e) => setFormData(prev => ({ ...prev, showInLandingPage: e.target.checked }))}
          disabled={saving}
          className="w-5 h-5 rounded border-border text-primary"
        />
        <div>
          <label htmlFor="showInLandingPage" className="text-sm font-medium text-foreground block">
            Show in Landing Page
          </label>
          <span className="text-xs text-muted-foreground">
            Display this page as a section on the home page
          </span>
        </div>
      </div>

      {formData.showInLandingPage && (
        <>
          {/* Section Type */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Section Type</label>
            <select
              value={formData.sectionType}
              onChange={(e) => setFormData(prev => ({ ...prev, sectionType: e.target.value as Section['section_type'] }))}
              disabled={saving}
              className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {SECTION_TYPES.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              Choose how this section is rendered on the landing page
            </p>
          </div>

          {/* Landing Page Order */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Display Order</label>
            <input
              type="number"
              value={formData.landingPageOrder}
              onChange={(e) => setFormData(prev => ({ ...prev, landingPageOrder: parseInt(e.target.value) || 0 }))}
              min={0}
              disabled={saving}
              className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="0"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Sections are displayed in ascending order (0 appears first). Sections with the same order can appear side by side.
            </p>
          </div>

          {/* Landing Page Width */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Section Width</label>
            <div className="grid grid-cols-3 gap-2">
              {WIDTH_OPTIONS.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, landingPageWidth: option.value }))}
                  disabled={saving}
                  className={`p-2 rounded-lg border-2 text-left transition-all ${
                    formData.landingPageWidth === option.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="font-medium text-xs text-foreground">{option.label}</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{option.description}</div>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Choose how wide this section appears. Consecutive partial-width sections that fit together will appear side by side.
            </p>
          </div>
        </>
      )}
    </>
  )
}
