import { useState, useEffect } from 'react'
import {
  X,
  Save,
  Loader2,
  ExternalLink,
  FileText,
  Link as LinkIcon,
} from 'lucide-react'
import { pagesApi, Page } from '../../services/api/pagesApi'
import { attachmentsApi } from '../../services/api/attachmentsApi'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'
import { useCreateMenu, useUpdateMenu } from '../../hooks/useNavigationMenus'
import { CoverImageUpload } from './CoverImageUpload'
import { MultiFileUpload, FileAttachment } from './MultiFileUpload'

interface ContentFormModalProps {
  menu: NavigationMenuItem | null
  parentOptions: NavigationMenuItem[]
  token: string
  schoolId: string
  onSave: () => void
  onCancel: () => void
  createMenu: ReturnType<typeof useCreateMenu>
  updateMenu: ReturnType<typeof useUpdateMenu>
}

export function ContentFormModal({
  menu,
  parentOptions,
  token,
  schoolId,
  onSave,
  onCancel,
  createMenu,
  updateMenu
}: ContentFormModalProps) {
  const [activeTab, setActiveTab] = useState<'page' | 'navigation'>('page')
  const [saving, setSaving] = useState(false)
  const [pageData, setPageData] = useState<Page | null>(null)
  const [loadingPage, setLoadingPage] = useState(false)

  const [formData, setFormData] = useState({
    title: menu?.title || '',
    slug: menu?.slug || '',
    menuType: menu?.is_external ? 'external' : 'page',
    parent: menu?.parent || '',
    href: menu?.href || '',
    externalUrl: menu?.external_url || '',
    openInNewTab: menu?.open_in_new_tab || false,
    showInNavigation: menu?.show_in_navigation ?? true,
    showInFooter: menu?.show_in_footer ?? false,
    displayOrder: menu?.display_order || 0,
    description: '',
    is_published: true,
    meta_title: '',
    meta_description: ''
  })

  // Cover image state
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null)
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null)

  // Attachments state
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [deletedAttachmentIds, setDeletedAttachmentIds] = useState<string[]>([])

  useEffect(() => {
    const loadPageData = async () => {
      // Reset state when menu changes
      setPageData(null)
      setCoverImageFile(null)
      setCoverImagePreview(null)
      setAttachments([])
      setDeletedAttachmentIds([])

      if (menu && !menu.is_external && menu.href) {
        setLoadingPage(true)
        try {
          const slug = menu.href.startsWith('/') ? menu.href.slice(1) : menu.href
          if (slug) {
            // Try to fetch page with the slug from href
            // Some pages use slashes (about/aim), some use hyphens (about-about-us)
            let page = null
            let actualSlug = slug

            try {
              page = await pagesApi.getPage(slug)
              actualSlug = slug
            } catch {
              // If not found with slash, try converting slashes to hyphens
              const hyphenSlug = slug.replace(/\//g, '-')
              if (hyphenSlug !== slug) {
                try {
                  page = await pagesApi.getPage(hyphenSlug)
                  actualSlug = hyphenSlug
                } catch {
                  // Page doesn't exist with either format
                }
              }
            }

            if (page) {
              setPageData(page)
              setFormData(prev => ({
                ...prev,
                description: page.description || '',
                is_published: page.is_published,
                meta_title: page.meta_title || '',
                meta_description: page.meta_description || ''
              }))
              // Set cover image preview from existing hero_image URL
              if (page.hero_image) {
                setCoverImagePreview(page.hero_image)
              }

              // Load existing attachments
              try {
                const existingAttachments = await attachmentsApi.getAttachments(actualSlug)
                setAttachments(existingAttachments.map(att => ({
                  id: att.id,
                  url: att.file,
                  name: att.title,
                  title: att.title,
                  description: att.description,
                  type: att.file_type,
                  size: att.file_size,
                  isNew: false,
                  created_at: att.created_at
                })))
              } catch (err) {
                console.log('No attachments found for page')
              }
            }
          }
        } catch (err) {
          console.log('Page not found, will create new')
        } finally {
          setLoadingPage(false)
        }
      }
    }
    loadPageData()
  }, [menu])

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    const slug = generateSlug(title)
    setFormData(prev => ({
      ...prev,
      title,
      slug: menu ? prev.slug : slug,
      href: menu ? prev.href : `/${slug}`
    }))
  }

  const handleCoverImageChange = (file: File) => {
    setCoverImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setCoverImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleCoverImageRemove = () => {
    setCoverImageFile(null)
    setCoverImagePreview(null)
  }

  const handleAttachmentsChange = (newAttachments: FileAttachment[]) => {
    // Track deleted existing attachments (those that were loaded from the server)
    const currentIds = new Set(newAttachments.map(a => a.id))
    const removedExisting = attachments.filter(a => !a.isNew && !currentIds.has(a.id))
    if (removedExisting.length > 0) {
      setDeletedAttachmentIds(prev => [...prev, ...removedExisting.map(a => a.id)])
    }
    setAttachments(newAttachments)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const menuPayload = {
        organization: 'c549b38e-cee9-4036-a2d4-58bc43a2494c',
        school: schoolId,
        parent: formData.parent || null,
        title: formData.title,
        slug: formData.slug,
        href: formData.menuType === 'external' ? '' : formData.href,
        menu_type: formData.menuType as 'page' | 'external',
        is_external: formData.menuType === 'external',
        external_url: formData.externalUrl || '',
        open_in_new_tab: formData.openInNewTab,
        show_in_navigation: formData.showInNavigation,
        show_in_footer: formData.showInFooter,
        display_order: formData.displayOrder || 0,
      }

      if (menu) {
        await updateMenu.mutateAsync({ id: menu.id, data: menuPayload, token })
      } else {
        await createMenu.mutateAsync({ data: menuPayload, token })
      }

      if (formData.menuType === 'page') {
        const pageSlug = formData.href.startsWith('/') ? formData.href.slice(1) : formData.href

        const pagePayload = {
          title: formData.title,
          slug: pageSlug,
          description: formData.description,
          is_published: formData.is_published,
          meta_title: formData.meta_title,
          meta_description: formData.meta_description,
          ...(coverImageFile && { hero_image: coverImageFile }),
          ...(coverImagePreview === null && pageData?.hero_image && { hero_image: null })
        }

        try {
          if (pageData) {
            await pagesApi.updatePage(pageData.slug, pagePayload)
          } else {
            await pagesApi.createPage(pagePayload)
          }

          // Delete removed attachments
          for (const id of deletedAttachmentIds) {
            try {
              await attachmentsApi.deleteAttachment(id)
            } catch (err) {
              console.error('Failed to delete attachment:', id, err)
            }
          }

          // Update existing attachments (title/description changes)
          const existingAttachments = attachments.filter(a => !a.isNew && a.id)
          for (const att of existingAttachments) {
            try {
              await attachmentsApi.updateAttachment(att.id, {
                title: att.title,
                description: att.description
              })
            } catch (err) {
              console.error('Failed to update attachment:', att.id, err)
            }
          }

          // Upload new attachments
          const newAttachments = attachments.filter(a => a.isNew && a.file)
          if (newAttachments.length > 0) {
            await attachmentsApi.uploadMultiple(
              newAttachments.map(a => ({
                file: a.file!,
                title: a.title,
                description: a.description
              })),
              pageSlug
            )
          }
        } catch (err) {
          console.error('Failed to save page:', err)
        }
      }

      onSave()
    } catch (error: any) {
      console.error('Error saving:', error)
      alert('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const isExternalLink = formData.menuType === 'external'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {menu ? 'Edit Page' : 'Add New Page'}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            disabled={saving}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isExternalLink && (
          <div className="flex border-b border-border px-6">
            <button
              onClick={() => setActiveTab('page')}
              className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'page'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Page Content
              </div>
            </button>
            <button
              onClick={() => setActiveTab('navigation')}
              className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'navigation'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <LinkIcon className="w-4 h-4" />
                Navigation Settings
              </div>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {loadingPage ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {!menu && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Type</label>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, menuType: 'page' })}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
                          formData.menuType === 'page'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border text-muted-foreground hover:border-primary/50'
                        }`}
                      >
                        <FileText className="w-5 h-5" />
                        <span className="font-medium">Internal Page</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, menuType: 'external' })}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-colors ${
                          formData.menuType === 'external'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border text-muted-foreground hover:border-primary/50'
                        }`}
                      >
                        <ExternalLink className="w-5 h-5" />
                        <span className="font-medium">External Link</span>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={handleTitleChange}
                    required
                    disabled={saving}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="e.g., About Us"
                  />
                </div>

                {isExternalLink ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">External URL *</label>
                      <input
                        type="url"
                        value={formData.externalUrl}
                        onChange={(e) => setFormData({ ...formData, externalUrl: e.target.value })}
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
                        onChange={(e) => setFormData({ ...formData, openInNewTab: e.target.checked })}
                        disabled={saving}
                        className="w-4 h-4 rounded border-border text-primary"
                      />
                      <label htmlFor="openInNewTab" className="text-sm text-foreground">Open in new tab</label>
                    </div>
                  </>
                ) : (
                  <>
                    {(activeTab === 'page' || menu === null) && (
                      <>
                        {/* Cover Image Upload */}
                        <CoverImageUpload
                          imagePreview={coverImagePreview}
                          onImageChange={handleCoverImageChange}
                          onImageRemove={handleCoverImageRemove}
                          disabled={saving}
                        />

                        {/* Description */}
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">Description *</label>
                          <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                          onAttachmentsChange={handleAttachmentsChange}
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
                            onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                            disabled={saving}
                            className="w-4 h-4 rounded border-border text-primary"
                          />
                          <label htmlFor="is_published" className="text-sm text-foreground">Published</label>
                        </div>
                      </>
                    )}

                    {activeTab === 'navigation' && menu !== null && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">URL Path *</label>
                          <input
                            type="text"
                            value={formData.href}
                            onChange={(e) => setFormData({ ...formData, href: e.target.value })}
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
                            onChange={(e) => setFormData({ ...formData, parent: e.target.value })}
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
                              onChange={(e) => setFormData({ ...formData, showInNavigation: e.target.checked })}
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
                              onChange={(e) => setFormData({ ...formData, showInFooter: e.target.checked })}
                              disabled={saving}
                              className="w-4 h-4 rounded border-border text-primary"
                            />
                            <label htmlFor="showInFooter" className="text-sm text-foreground">Show in footer</label>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="px-4 py-2 text-muted-foreground hover:bg-muted rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || loadingPage}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
