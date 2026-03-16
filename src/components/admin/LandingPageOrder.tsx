import { useState, useEffect } from 'react'
import {
  GripVertical,
  LayoutDashboard,
  Loader2,
  Eye,
  Trash2,
  ExternalLink,
  Columns,
  ArrowUpDown,
  Plus,
  EyeOff,
  Newspaper,
  Calendar,
  Images,
  Phone,
  User,
  BookOpen,
} from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { sectionsApi, Section, LandingPageWidth } from '../../services/api/sectionsApi'

// Helper functions for section type display
const getSectionTypeLabel = (type: Section['section_type']) => {
  const labels: Record<Section['section_type'], string> = {
    hero: 'Hero',
    about: 'About',
    features: 'Features',
    gallery: 'Gallery',
    news: 'News',
    events: 'Events',
    contact: 'Contact',
    principal: 'Principal',
    courses: 'Courses',
    custom: 'Custom',
  }
  return labels[type] || type
}

const getSectionTypeBadgeColor = (type: Section['section_type']) => {
  const colors: Record<Section['section_type'], string> = {
    hero: 'bg-purple-100 text-purple-800',
    about: 'bg-blue-100 text-blue-800',
    features: 'bg-green-100 text-green-800',
    gallery: 'bg-yellow-100 text-yellow-800',
    news: 'bg-red-100 text-red-800',
    events: 'bg-orange-100 text-orange-800',
    contact: 'bg-pink-100 text-pink-800',
    principal: 'bg-indigo-100 text-indigo-800',
    courses: 'bg-teal-100 text-teal-800',
    custom: 'bg-gray-100 text-gray-800',
  }
  return colors[type] || 'bg-gray-100 text-gray-800'
}

interface SortableLandingSectionProps {
  section: Section
  onRemove: (id: string) => void
  onWidthChange: (id: string, width: LandingPageWidth) => void
}

function SortableLandingSection({ section, onRemove, onWidthChange }: SortableLandingSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const widthOptions: { value: LandingPageWidth; label: string }[] = [
    { value: 'full', label: 'Full' },
    { value: 'three-quarters', label: '3/4' },
    { value: 'two-thirds', label: '2/3' },
    { value: 'half', label: '1/2' },
    { value: 'third', label: '1/3' },
    { value: 'quarter', label: '1/4' },
  ]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-4 bg-white rounded-lg border border-border hover:shadow-md transition-shadow"
    >
      <button
        className="cursor-grab active:cursor-grabbing hover:bg-muted rounded p-1"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-5 h-5 text-muted-foreground" />
      </button>

      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
        <span className="text-lg font-bold text-primary">{section.landing_page_order}</span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{section.title}</span>
          <span className={`inline-flex items-center px-2 py-0.5 text-xs rounded-full ${getSectionTypeBadgeColor(section.section_type)}`}>
            {getSectionTypeLabel(section.section_type)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-0.5 truncate">
          {section.slug}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {/* Width selector */}
        <div className="flex items-center gap-1">
          <Columns className="w-4 h-4 text-muted-foreground" />
          <select
            value={section.landing_page_width || 'full'}
            onChange={(e) => onWidthChange(section.id, e.target.value as LandingPageWidth)}
            className="text-sm border border-border rounded-md px-2 py-1 bg-white hover:bg-muted transition-colors"
          >
            {widthOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Preview link */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 hover:bg-muted rounded-lg transition-colors"
          title="Preview on landing page"
        >
          <Eye className="w-4 h-4 text-muted-foreground" />
        </a>

        {/* Remove from landing page */}
        <button
          onClick={() => onRemove(section.id)}
          className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
          title="Remove from landing page"
        >
          <Trash2 className="w-4 h-4 text-destructive" />
        </button>
      </div>
    </div>
  )
}

export function LandingPageOrder() {
  const [sections, setSections] = useState<Section[]>([])
  const [availableSections, setAvailableSections] = useState<Section[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Load all sections (both on landing page and available)
  const loadAllSections = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const allSections = await sectionsApi.getSections()
      const landingSections = allSections
        .filter(s => s.show_in_landing_page)
        .sort((a, b) => a.landing_page_order - b.landing_page_order)
      const hiddenSections = allSections.filter(s => !s.show_in_landing_page)
      setSections(landingSections)
      setAvailableSections(hiddenSections)
    } catch (err) {
      setError('Failed to load sections')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAllSections()
  }, [])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = sections.findIndex(s => s.id === active.id)
    const newIndex = sections.findIndex(s => s.id === over.id)

    if (oldIndex === -1 || newIndex === -1) {
      return
    }

    const newSections = arrayMove(sections, oldIndex, newIndex)
    // Update order values
    const updatedSections = newSections.map((section, index) => ({
      ...section,
      landing_page_order: index + 1,
    }))
    setSections(updatedSections)

    // Save to API
    setIsSaving(true)
    try {
      const reorderItems = updatedSections.map((section) => ({
        id: section.id,
        landing_page_order: section.landing_page_order,
      }))
      await sectionsApi.reorderLandingPageSections(reorderItems)
    } catch (err) {
      // Revert on error
      setSections(sections)
      setError('Failed to save order')
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemove = async (id: string) => {
    // eslint-disable-next-line no-alert
    if (!window.confirm('Remove this section from the landing page?')) {
      return
    }

    setIsSaving(true)
    try {
      await sectionsApi.updateSection(id, { show_in_landing_page: false })
      const removedSection = sections.find(s => s.id === id)
      setSections(sections.filter(s => s.id !== id))
      if (removedSection) {
        setAvailableSections([...availableSections, { ...removedSection, show_in_landing_page: false }])
      }
    } catch (err) {
      setError('Failed to remove section')
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddToLandingPage = async (id: string) => {
    setIsSaving(true)
    try {
      const maxOrder = sections.length > 0
        ? Math.max(...sections.map(s => s.landing_page_order)) + 1
        : 1
      await sectionsApi.updateSection(id, {
        show_in_landing_page: true,
        landing_page_order: maxOrder
      })
      const addedSection = availableSections.find(s => s.id === id)
      setAvailableSections(availableSections.filter(s => s.id !== id))
      if (addedSection) {
        setSections([...sections, {
          ...addedSection,
          show_in_landing_page: true,
          landing_page_order: maxOrder
        }])
      }
    } catch (err) {
      setError('Failed to add section to landing page')
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  // Check which quick-add section types are missing
  const allSectionsList = [...sections, ...availableSections]
  const hasNewsSection = allSectionsList.some(s => s.section_type === 'news')
  const hasEventsSection = allSectionsList.some(s => s.section_type === 'events')
  const hasGallerySection = allSectionsList.some(s => s.section_type === 'gallery')
  const hasContactSection = allSectionsList.some(s => s.section_type === 'contact')
  const hasPrincipalSection = allSectionsList.some(s => s.section_type === 'principal')
  const hasCoursesSection = allSectionsList.some(s => s.section_type === 'courses')

  const quickAddSections = [
    { type: 'news' as const, title: 'Latest News', icon: Newspaper, exists: hasNewsSection, color: 'bg-red-100 text-red-800' },
    { type: 'events' as const, title: 'Upcoming Events', icon: Calendar, exists: hasEventsSection, color: 'bg-orange-100 text-orange-800' },
    { type: 'gallery' as const, title: 'Photo Gallery', icon: Images, exists: hasGallerySection, color: 'bg-yellow-100 text-yellow-800' },
    { type: 'contact' as const, title: 'Contact Us', icon: Phone, exists: hasContactSection, color: 'bg-pink-100 text-pink-800' },
    { type: 'principal' as const, title: "Principal's Message", icon: User, exists: hasPrincipalSection, color: 'bg-indigo-100 text-indigo-800' },
    { type: 'courses' as const, title: 'Our Courses', icon: BookOpen, exists: hasCoursesSection, color: 'bg-teal-100 text-teal-800' },
  ]

  const handleQuickAddSection = async (sectionType: Section['section_type'], title: string) => {
    setIsSaving(true)
    try {
      const maxOrder = sections.length > 0
        ? Math.max(...sections.map(s => s.landing_page_order)) + 1
        : 1

      const newSection = await sectionsApi.createSection({
        title,
        slug: sectionType,
        section_type: sectionType,
        show_in_landing_page: true,
        landing_page_order: maxOrder,
        landing_page_width: 'full',
        is_visible: true,
      })

      setSections([...sections, newSection])
    } catch (err) {
      setError(`Failed to create ${title} section`)
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  const handleWidthChange = async (id: string, width: LandingPageWidth) => {
    // Update locally first
    setSections(sections.map(s =>
      s.id === id ? { ...s, landing_page_width: width } : s
    ))

    // Save to API
    try {
      await sectionsApi.updateSection(id, { landing_page_width: width })
    } catch (err) {
      setError('Failed to update width')
      console.error(err)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Landing Page Order</h2>
          <p className="text-muted-foreground">
            Drag to reorder sections on the landing page. Changes are saved automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSaving && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </div>
          )}
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Preview Landing Page</span>
          </a>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
          <p className="text-destructive">{error}</p>
        </div>
      )}

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4" />
          How Landing Page Ordering Works
        </h3>
        <ul className="text-xs text-blue-800 space-y-1">
          <li><strong>Drag & Drop:</strong> Reorder sections by dragging them up or down</li>
          <li><strong>Width:</strong> Set section width (Full, Half, Third, Two-thirds) for side-by-side layouts</li>
          <li><strong>Same Width Position:</strong> Sections with partial widths (Half, Third) at the same position appear side-by-side</li>
          <li><strong>Full Width:</strong> Each full-width section gets its own scroll snap section</li>
        </ul>
      </div>

      {/* Quick Add Sections */}
      {quickAddSections.some(s => !s.exists) && (
        <div className="bg-white rounded-lg border border-border">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Quick Add Sections
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Create common section types and add them to the landing page instantly.
            </p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {quickAddSections.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.type}
                    onClick={() => handleQuickAddSection(item.type, item.title)}
                    disabled={isSaving || item.exists}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border transition-all ${
                      item.exists
                        ? 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'
                        : 'bg-white border-border hover:border-primary hover:shadow-md cursor-pointer'
                    }`}
                    title={item.exists ? `${item.title} section already exists` : `Create ${item.title} section`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-center">{item.title}</span>
                    {item.exists ? (
                      <span className="text-xs text-muted-foreground">Already exists</span>
                    ) : (
                      <span className="text-xs text-primary flex items-center gap-1">
                        <Plus className="w-3 h-3" /> Add
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{sections.length}</p>
              <p className="text-sm text-muted-foreground">Landing Sections</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Columns className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {sections.filter(s => s.landing_page_width === 'full' || !s.landing_page_width).length}
              </p>
              <p className="text-sm text-muted-foreground">Full Width</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Columns className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {sections.filter(s => s.landing_page_width && s.landing_page_width !== 'full').length}
              </p>
              <p className="text-sm text-muted-foreground">Partial Width</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sections List */}
      <div className="bg-white rounded-lg border border-border">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">Section Order</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Drag to reorder. Sections appear in this order on the landing page.
          </p>
        </div>
        <div className="p-6">
          {sections.length === 0 ? (
            <div className="text-center py-12">
              <LayoutDashboard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No sections added to landing page yet.</p>
              <p className="text-sm text-muted-foreground mt-2">
                Go to Content Manager and click the dashboard icon to add sections.
              </p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sections.map(s => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {sections.map((section) => (
                    <SortableLandingSection
                      key={section.id}
                      section={section}
                      onRemove={handleRemove}
                      onWidthChange={handleWidthChange}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>

      {/* Available Sections (Hidden from Landing Page) */}
      <div className="bg-white rounded-lg border border-border">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-muted-foreground" />
            Available Sections
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Sections not currently shown on the landing page. Click the + button to add them.
          </p>
        </div>
        <div className="p-6">
          {availableSections.length === 0 ? (
            <div className="text-center py-8">
              <Eye className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">All sections are currently on the landing page.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {availableSections.map((section) => (
                <div
                  key={section.id}
                  className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-border hover:bg-gray-100 transition-colors"
                >
                  <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{section.title}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 text-xs rounded-full ${getSectionTypeBadgeColor(section.section_type)}`}>
                        {getSectionTypeLabel(section.section_type)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 truncate">
                      {section.slug}
                    </p>
                  </div>

                  <button
                    onClick={() => handleAddToLandingPage(section.id)}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    title="Add to landing page"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-sm">Add</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
