import { CoverImageUpload } from '../CoverImageUpload'
import { MultiFileUpload } from '../MultiFileUpload'
import type { PageContentTabProps } from './types'

export function PageContentTab({
  formData,
  setFormData,
  saving,
  coverImagePreview,
  attachments,
  onCoverImageChange,
  onCoverImageRemove,
  onAttachmentsChange,
}: PageContentTabProps) {
  return (
    <>
      {/* Cover Image Upload */}
      <CoverImageUpload
        imagePreview={coverImagePreview}
        onImageChange={onCoverImageChange}
        onImageRemove={onCoverImageRemove}
        disabled={saving}
      />

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Description *</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          rows={4}
          required={formData.menuType === 'page'}
          disabled={saving}
          className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          placeholder="Brief description of this page..."
        />
      </div>

      {/* Multi File Upload (Attachments) */}
      <MultiFileUpload
        attachments={attachments}
        onAttachmentsChange={onAttachmentsChange}
        disabled={saving}
        label="Page Attachments"
        helpText="Upload documents, PDFs, images, or other files"
        maxFiles={10}
      />

      {/* Published */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="is_published"
          checked={formData.is_published}
          onChange={(e) => setFormData(prev => ({ ...prev, is_published: e.target.checked }))}
          disabled={saving}
          className="w-4 h-4 rounded border-border text-primary"
        />
        <label htmlFor="is_published" className="text-sm text-foreground">Published</label>
      </div>
    </>
  )
}
