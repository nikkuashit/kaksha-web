import { useState } from 'react'
import {
  X,
  Save,
  Loader2,
  ExternalLink,
  FileText,
  Link as LinkIcon,
  LayoutDashboard,
} from 'lucide-react'
import { toast } from 'sonner'
import { pagesApi, Page } from '../../services/api/pagesApi'
import { attachmentsApi } from '../../services/api/attachmentsApi'
import { sectionsApi } from '../../services/api/sectionsApi'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'
import { useCreateMenu, useUpdateMenu } from '../../hooks/useNavigationMenus'
import {
  PageContentTab,
  LandingPageTab,
  NavigationTab,
  ExternalLinkForm,
  useContentForm,
} from './content-form'

interface ContentFormModalProps {
  menu: NavigationMenuItem | null
  parentOptions: NavigationMenuItem[]
  token: string
  onSave: () => void
  onCancel: () => void
  createMenu: ReturnType<typeof useCreateMenu>
  updateMenu: ReturnType<typeof useUpdateMenu>
}

export function ContentFormModal({
  menu,
  parentOptions,
  token,
  onSave,
  onCancel,
  createMenu,
  updateMenu
}: ContentFormModalProps) {
  const [activeTab, setActiveTab] = useState<'page' | 'navigation' | 'landing'>('page')

  const {
    formData,
    setFormData,
    pageData,
    sectionData,
    coverImageFile,
    coverImagePreview,
    attachments,
    deletedAttachmentIds,
    loadingPage,
    saving,
    setSaving,
    handleTitleChange,
    handleCoverImageChange,
    handleCoverImageRemove,
    handleAttachmentsChange,
  } = useContentForm({ menu })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const menuPayload = {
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

        const pagePayload: {
          title: string;
          slug: string;
          description: string;
          is_published: boolean;
          meta_title: string;
          meta_description: string;
          hero_image?: File;
        } = {
          title: formData.title,
          slug: pageSlug,
          description: formData.description,
          is_published: formData.is_published,
          meta_title: formData.meta_title,
          meta_description: formData.meta_description,
        }

        if (coverImageFile) {
          pagePayload.hero_image = coverImageFile
        }

        try {
          let savedPage: Page | null = null
          if (pageData) {
            savedPage = await pagesApi.updatePage(pageData.id, pagePayload)
          } else {
            savedPage = await pagesApi.createPage(pagePayload)
          }

          // Handle section for landing page settings
          if (savedPage) {
            // Sanitize slug for section (replace slashes with hyphens for nested pages)
            const sectionSlug = formData.slug.replace(/\//g, '-')

            const sectionPayload = {
              page: savedPage.id,
              title: formData.title,
              slug: sectionSlug,
              section_type: formData.sectionType,
              content: { description: formData.description },
              show_in_landing_page: formData.showInLandingPage,
              landing_page_order: formData.landingPageOrder,
              landing_page_width: formData.landingPageWidth,
              is_visible: formData.is_published
            }

            try {
              if (sectionData) {
                // Update existing section
                await sectionsApi.updateSection(sectionData.id, sectionPayload)
              } else {
                // Check if section exists for this page before creating
                const existingSection = await sectionsApi.getSectionByPageId(savedPage.id)
                if (existingSection) {
                  // Update the existing section
                  await sectionsApi.updateSection(existingSection.id, sectionPayload)
                } else if (formData.showInLandingPage) {
                  // Only create if showing in landing page and no section exists
                  await sectionsApi.createSection(sectionPayload)
                }
              }
            } catch (err) {
              console.error('Failed to save section:', err)
            }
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

      toast.success(menu ? 'Page updated successfully' : 'Page created successfully')
      onSave()
    } catch (error: unknown) {
      console.error('Error saving:', error)
      toast.error('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const isExternalLink = formData.menuType === 'external'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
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

        {/* Tabs */}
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
              onClick={() => setActiveTab('landing')}
              className={`px-4 py-3 font-medium text-sm transition-colors border-b-2 -mb-px ${
                activeTab === 'landing'
                  ? 'text-primary border-primary'
                  : 'text-muted-foreground border-transparent hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4" />
                Landing Page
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {loadingPage ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Type selector for new items */}
                {!menu && (
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Type</label>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, menuType: 'page' }))}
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
                        onClick={() => setFormData(prev => ({ ...prev, menuType: 'external' }))}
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

                {/* Title field (always shown) */}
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

                {/* Content based on type and tab */}
                {isExternalLink ? (
                  <ExternalLinkForm
                    formData={formData}
                    setFormData={setFormData}
                    saving={saving}
                  />
                ) : (
                  <>
                    {(activeTab === 'page' || menu === null) && (
                      <PageContentTab
                        formData={formData}
                        setFormData={setFormData}
                        saving={saving}
                        coverImagePreview={coverImagePreview}
                        attachments={attachments}
                        onCoverImageChange={handleCoverImageChange}
                        onCoverImageRemove={handleCoverImageRemove}
                        onAttachmentsChange={handleAttachmentsChange}
                      />
                    )}

                    {activeTab === 'navigation' && menu !== null && (
                      <NavigationTab
                        formData={formData}
                        setFormData={setFormData}
                        saving={saving}
                        parentOptions={parentOptions}
                      />
                    )}

                    {activeTab === 'landing' && (
                      <LandingPageTab
                        formData={formData}
                        setFormData={setFormData}
                        saving={saving}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </div>

          {/* Footer */}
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
