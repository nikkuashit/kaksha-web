import { useState, useEffect } from 'react'
import {
  Edit,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  GripVertical,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Loader2,
} from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { toast } from 'sonner'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'
import { sectionsApi, Section } from '../../services/api/sectionsApi'
import { pagesApi } from '../../services/api/pagesApi'

interface SortableMenuItemProps {
  item: NavigationMenuItem
  isExpanded: boolean
  onToggleExpand: (id: string) => void
  onEdit: (menu: NavigationMenuItem) => void
  onDelete: (id: string) => void
  onToggleActive: (id: string, isActive: boolean) => void
}

// Child menu item component with its own landing page toggle state
function ChildMenuItem({
  child,
  onEdit,
  onDelete,
}: {
  child: NavigationMenuItem
  onEdit: (menu: NavigationMenuItem) => void
  onDelete: (id: string) => void
}) {
  const [sectionData, setSectionData] = useState<Section | null>(null)
  const [togglingLanding, setTogglingLanding] = useState(false)

  // Load section data for landing page toggle
  useEffect(() => {
    const loadSectionData = async () => {
      if (!child.href) return

      try {
        const slug = child.href.startsWith('/') ? child.href.slice(1) : child.href
        if (slug) {
          try {
            const page = await pagesApi.getPage(slug)
            if (page) {
              const section = await sectionsApi.getSectionByPageId(page.id)
              setSectionData(section)
            }
          } catch {
            setSectionData(null)
          }
        }
      } catch (err) {
        console.log('Failed to load section data')
      }
    }

    loadSectionData()
  }, [child.href])

  const handleToggleLandingPage = async () => {
    if (!child.href) return

    setTogglingLanding(true)
    try {
      const slug = child.href.startsWith('/') ? child.href.slice(1) : child.href

      if (sectionData) {
        const newShowInLanding = !sectionData.show_in_landing_page
        const updated = await sectionsApi.updateSection(sectionData.id, {
          show_in_landing_page: newShowInLanding
        })
        setSectionData(updated)
      } else {
        try {
          const page = await pagesApi.getPage(slug)
          if (page) {
            const newSection = await sectionsApi.createSection({
              page: page.id,
              title: child.title,
              slug: child.slug,
              section_type: 'custom',
              content: { description: '' },
              show_in_landing_page: true,
              landing_page_order: 99,
              is_visible: true
            })
            setSectionData(newSection)
          }
        } catch {
          toast.warning('Please save the page first before enabling landing page')
        }
      }
    } catch (err) {
      console.error('Failed to toggle landing page:', err)
      toast.error('Failed to update landing page setting')
    } finally {
      setTogglingLanding(false)
    }
  }

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border border-border ${
      !child.is_active ? 'opacity-60 bg-muted/30' : 'bg-muted/20'
    }`}>
      <div className="w-6 h-6 rounded flex items-center justify-center bg-blue-50">
        <FileText className="w-3 h-3 text-blue-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground text-sm">{child.title}</span>
          {sectionData?.show_in_landing_page && (
            <span className="inline-flex items-center px-1.5 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
              Landing
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">{child.href}</p>
      </div>
      <div className="flex items-center gap-1">
        {/* Landing Page Toggle for child */}
        <button
          onClick={handleToggleLandingPage}
          disabled={togglingLanding}
          className={`p-1.5 rounded-lg transition-colors ${
            sectionData?.show_in_landing_page
              ? 'bg-primary/10 hover:bg-primary/20'
              : 'hover:bg-muted'
          }`}
          title={sectionData?.show_in_landing_page ? 'Remove from landing page' : 'Add to landing page'}
        >
          {togglingLanding ? (
            <Loader2 className="w-3 h-3 animate-spin text-primary" />
          ) : (
            <LayoutDashboard className={`w-3 h-3 ${
              sectionData?.show_in_landing_page ? 'text-primary' : 'text-muted-foreground'
            }`} />
          )}
        </button>
        <a
          href={child.href}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 hover:bg-muted rounded-lg transition-colors"
          title="Preview"
        >
          <ExternalLink className="w-3 h-3 text-muted-foreground" />
        </a>
        <button
          onClick={() => onEdit(child)}
          className="p-1.5 hover:bg-muted rounded-lg transition-colors"
          title="Edit"
        >
          <Edit className="w-3 h-3 text-muted-foreground" />
        </button>
        <button
          onClick={() => onDelete(child.id)}
          className="p-1.5 hover:bg-destructive/10 rounded-lg transition-colors"
          title="Delete"
        >
          <Trash2 className="w-3 h-3 text-destructive" />
        </button>
      </div>
    </div>
  )
}

export function SortableMenuItem({
  item,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onToggleActive,
}: SortableMenuItemProps) {
  const [sectionData, setSectionData] = useState<Section | null>(null)
  const [loadingSection, setLoadingSection] = useState(false)
  const [togglingLanding, setTogglingLanding] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // Check if this item can show landing page toggle (no children or single child, and not external)
  const canShowLandingToggle = !item.is_external && (!item.children || item.children.length <= 1)

  // Load section data for landing page toggle
  useEffect(() => {
    const loadSectionData = async () => {
      if (!canShowLandingToggle || !item.href) return

      setLoadingSection(true)
      try {
        const slug = item.href.startsWith('/') ? item.href.slice(1) : item.href
        if (slug) {
          // First get the page to find its ID
          try {
            const page = await pagesApi.getPage(slug)
            if (page) {
              const section = await sectionsApi.getSectionByPageId(page.id)
              setSectionData(section)
            }
          } catch {
            // Page or section not found
            setSectionData(null)
          }
        }
      } catch (err) {
        console.log('Failed to load section data')
      } finally {
        setLoadingSection(false)
      }
    }

    loadSectionData()
  }, [item.href, canShowLandingToggle])

  const handleToggleLandingPage = async () => {
    if (!item.href) return

    setTogglingLanding(true)
    try {
      const slug = item.href.startsWith('/') ? item.href.slice(1) : item.href

      if (sectionData) {
        // Update existing section
        const newShowInLanding = !sectionData.show_in_landing_page
        const updated = await sectionsApi.updateSection(sectionData.id, {
          show_in_landing_page: newShowInLanding
        })
        setSectionData(updated)
      } else {
        // Need to create a section - get the page first
        try {
          const page = await pagesApi.getPage(slug)
          if (page) {
            const newSection = await sectionsApi.createSection({
              page: page.id,
              title: item.title,
              slug: item.slug,
              section_type: 'custom',
              content: { description: '' },
              show_in_landing_page: true,
              landing_page_order: 99,
              is_visible: true
            })
            setSectionData(newSection)
          }
        } catch {
          toast.warning('Please save the page first before enabling landing page')
        }
      }
    } catch (err) {
      console.error('Failed to toggle landing page:', err)
      toast.error('Failed to update landing page setting')
    } finally {
      setTogglingLanding(false)
    }
  }

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={`flex items-center gap-3 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors ${
          !item.is_active ? 'opacity-60 bg-muted/30' : 'bg-white'
        }`}
      >
        <button
          className="cursor-grab active:cursor-grabbing hover:bg-muted rounded p-1"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </button>

        <button
          onClick={() => item.children && onToggleExpand(item.id)}
          className="p-1 hover:bg-muted rounded"
          disabled={!item.children || item.children.length === 0}
        >
          {item.children && item.children.length > 0 ? (
            isExpanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            )
          ) : (
            <div className="w-4 h-4" />
          )}
        </button>

        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          item.is_external ? 'bg-purple-100' : 'bg-blue-100'
        }`}>
          {item.is_external ? (
            <ExternalLink className="w-4 h-4 text-purple-600" />
          ) : (
            <FileText className="w-4 h-4 text-blue-600" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{item.title}</span>
            {item.is_external && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded-full">
                External
              </span>
            )}
            {item.children && item.children.length > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                {item.children.length} sub-page{item.children.length > 1 ? 's' : ''}
              </span>
            )}
            {!item.is_active && (
              <span className="inline-flex items-center px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                Hidden
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5 truncate">
            {item.is_external ? item.external_url : item.href}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {/* Landing Page Toggle - only for items without multiple children */}
          {canShowLandingToggle && (
            <button
              onClick={handleToggleLandingPage}
              disabled={togglingLanding || loadingSection}
              className={`p-2 rounded-lg transition-colors ${
                sectionData?.show_in_landing_page
                  ? 'bg-primary/10 hover:bg-primary/20'
                  : 'hover:bg-muted'
              }`}
              title={sectionData?.show_in_landing_page ? 'Remove from landing page' : 'Add to landing page'}
            >
              {togglingLanding ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <LayoutDashboard className={`w-4 h-4 ${
                  sectionData?.show_in_landing_page ? 'text-primary' : 'text-muted-foreground'
                }`} />
              )}
            </button>
          )}
          <button
            onClick={() => onToggleActive(item.id, item.is_active)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title={item.is_active ? 'Hide from navigation' : 'Show in navigation'}
          >
            {item.is_active ? (
              <Eye className="w-4 h-4 text-green-600" />
            ) : (
              <EyeOff className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
          {!item.is_external && (
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              title="Preview page"
            >
              <ExternalLink className="w-4 h-4 text-muted-foreground" />
            </a>
          )}
          <button
            onClick={() => onEdit(item)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title="Edit"
          >
            <Edit className="w-4 h-4 text-muted-foreground" />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </button>
        </div>
      </div>

      {item.children && item.children.length > 0 && isExpanded && (
        <div className="ml-12 mt-2 space-y-2">
          {item.children.map((child) => (
            <ChildMenuItem
              key={child.id}
              child={child}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}
