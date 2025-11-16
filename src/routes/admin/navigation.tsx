import { createFileRoute } from '@tanstack/react-router'
import { ProtectedRoute } from '../../components/auth/ProtectedRoute'
import {
  Plus,
  Edit,
  Trash2,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  GripVertical,
  Eye,
  EyeOff,
  Save,
  X
} from 'lucide-react'
import { useState, useEffect } from 'react'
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
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  useAdminNavigationMenus,
  useCreateMenu,
  useUpdateMenu,
  useDeleteMenu,
  useToggleMenuActive,
  useReorderMenus,
} from '../../hooks/useNavigationMenus'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'

export const Route = createFileRoute('/admin/navigation')({
  component: NavigationManager,
})

interface MenuFormData {
  title: string
  slug: string
  menuType: 'page' | 'external'
  parent: string
  href: string
  externalUrl: string
  openInNewTab: boolean
  showInNavigation: boolean
  showInFooter: boolean
  displayOrder: number
}

function NavigationManager() {
  const token = localStorage.getItem('token') || ''
  // St. Vincent Pallotti School Korba UUID
  const schoolId = 'aded93c5-4cb0-4be2-bdff-0a0b02764a0e' // TODO: Get from auth context

  // Fetch menus from API
  const { data: apiMenus, isLoading, error } = useAdminNavigationMenus(schoolId, token)
  const createMenu = useCreateMenu()
  const updateMenu = useUpdateMenu()
  const deleteMenu = useDeleteMenu()
  const toggleActive = useToggleMenuActive()
  const reorderMenus = useReorderMenus()

  const [menus, setMenus] = useState<NavigationMenuItem[]>([])
  const [isCreating, setIsCreating] = useState(false)
  const [editingMenu, setEditingMenu] = useState<NavigationMenuItem | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  // Update local state when API data changes
  useEffect(() => {
    if (apiMenus) {
      setMenus(apiMenus)
      // Auto-expand items with children
      const itemsWithChildren = apiMenus
        .filter(m => m.children && m.children.length > 0)
        .map(m => m.id)
      setExpandedItems(new Set(itemsWithChildren))
    }
  }, [apiMenus])

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this menu item?')) {
      await deleteMenu.mutateAsync({ id, token })
    }
  }

  const handleToggleActive = async (id: string, isActive: boolean) => {
    await toggleActive.mutateAsync({ id, isActive: !isActive, token })
  }

  const handleSaveMenu = async (data: MenuFormData) => {
    // Check if we have a valid token
    if (!token || token === 'mock-jwt-token') {
      alert('Authentication required. Please set up proper authentication to create/edit menu items.\n\nFor testing, you can create menu items via Django admin panel at:\nhttp://localhost:8000/admin/')
      return
    }

    try {
      const payload = {
        organization: 'c549b38e-cee9-4036-a2d4-58bc43a2494c', // St. Vincent Pallotti School System
        school: schoolId,
        parent: data.parent || null,
        title: data.title,
        slug: data.slug,
        href: data.menuType === 'external' ? '' : data.href,
        menu_type: data.menuType as 'page' | 'external',
        is_external: data.menuType === 'external',
        external_url: data.externalUrl || undefined,
        open_in_new_tab: data.openInNewTab,
        show_in_navigation: data.showInNavigation,
        show_in_footer: data.showInFooter,
        display_order: data.displayOrder || 0,
      }

      if (editingMenu) {
        await updateMenu.mutateAsync({ id: editingMenu.id, data: payload, token })
      } else {
        await createMenu.mutateAsync({ data: payload, token })
      }

      setIsCreating(false)
      setEditingMenu(null)
    } catch (error: any) {
      console.error('Error saving menu:', error)
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to save menu item'
      alert(`Failed to save menu item:\n${errorMsg}\n\nFor testing, you can create menu items via Django admin panel at:\nhttp://localhost:8000/admin/`)
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = menus.findIndex(m => m.id === active.id)
    const newIndex = menus.findIndex(m => m.id === over.id)

    if (oldIndex === -1 || newIndex === -1) {
      return
    }

    // Optimistically update UI
    const newMenus = arrayMove(menus, oldIndex, newIndex)
    setMenus(newMenus)

    // Update display_order for all affected items
    const reorderItems = newMenus.map((menu, index) => ({
      id: menu.id,
      display_order: index + 1
    }))

    try {
      await reorderMenus.mutateAsync({ items: reorderItems, token })
    } catch (error) {
      // Revert on error
      setMenus(menus)
      alert('Failed to reorder menus')
    }
  }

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

  if (isLoading) {
    return (
      <ProtectedRoute requiredRole={['admin', 'super_admin', 'school_admin']}>
        <div className="min-h-screen bg-background p-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading navigation menus...</p>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  if (error) {
    return (
      <ProtectedRoute requiredRole={['admin', 'super_admin', 'school_admin']}>
        <div className="min-h-screen bg-background p-6">
          <div className="max-w-7xl mx-auto">
            <div className="bg-destructive/10 border border-destructive rounded-lg p-6 text-center">
              <p className="text-destructive font-semibold">Error loading menus</p>
              <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute requiredRole={['admin', 'super_admin', 'school_admin']}>
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Navigation Menu</h1>
              <p className="text-muted-foreground">
                Manage your website navigation menus and structure
              </p>
            </div>
            <button
              onClick={() => setIsCreating(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Menu Item</span>
            </button>
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-border p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Total Items</h3>
              <p className="text-2xl font-bold text-foreground">{menus.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-border p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Active</h3>
              <p className="text-2xl font-bold text-green-600">
                {menus.filter(m => m.is_active).length}
              </p>
            </div>
            <div className="bg-white rounded-lg border border-border p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">External Links</h3>
              <p className="text-2xl font-bold text-blue-600">
                {menus.filter(m => m.is_external).length}
              </p>
            </div>
          </div>

          {/* Auth Notice for Mock Token */}
          {(!token || token === 'mock-jwt-token') && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-yellow-900 mb-1">View-Only Mode</h3>
                  <p className="text-xs text-yellow-800 mb-2">
                    You're in view-only mode. To create/edit menus, use the Django admin panel:
                  </p>
                  <a
                    href="http://localhost:8000/admin/cms/navigationmenu/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-yellow-900 underline hover:text-yellow-700"
                  >
                    Open Django Admin Panel
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Menu Behavior Guide */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">Menu Behavior Guide</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-blue-800">
              <div>
                <strong>Single Child:</strong> Clicking parent navigates directly to the child page
              </div>
              <div>
                <strong>Multiple Children:</strong> Clicking parent shows dropdown menu
              </div>
              <div>
                <strong>External Link:</strong> Clicking redirects to external URL
              </div>
            </div>
          </div>

          {/* Menu Tree with Drag and Drop */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Menu Structure</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Drag items to reorder. Changes are saved automatically.
              </p>
            </div>
            <div className="p-6">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={menus.map(m => m.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <MenuTree
                    items={menus}
                    expandedItems={expandedItems}
                    onToggleExpand={toggleExpand}
                    onEdit={setEditingMenu}
                    onDelete={handleDelete}
                    onToggleActive={handleToggleActive}
                  />
                </SortableContext>
              </DndContext>

              {menus.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No menu items yet. Create your first menu item to get started.</p>
                </div>
              )}
            </div>
          </div>

          {/* Menu Form Modal */}
          {(isCreating || editingMenu) && (
            <MenuFormModal
              menu={editingMenu}
              parentOptions={menus.filter(m => !m.parent)}
              onSave={handleSaveMenu}
              onCancel={() => {
                setIsCreating(false)
                setEditingMenu(null)
              }}
              isSaving={createMenu.isPending || updateMenu.isPending}
            />
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}

// Sortable Menu Item Component
interface SortableMenuItemProps {
  item: NavigationMenuItem
  isExpanded: boolean
  onToggleExpand: (id: string) => void
  onEdit: (menu: NavigationMenuItem) => void
  onDelete: (id: string) => void
  onToggleActive: (id: string, isActive: boolean) => void
}

function SortableMenuItem({
  item,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onToggleActive,
}: SortableMenuItemProps) {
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

  return (
    <div ref={setNodeRef} style={style}>
      <div
        className={`flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors ${
          !item.is_active ? 'opacity-60' : ''
        }`}
      >
        {/* Drag Handle */}
        <button
          className="cursor-grab active:cursor-grabbing hover:bg-muted rounded p-1"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </button>

        {/* Expand/Collapse */}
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

        {/* Menu Info */}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{item.title}</span>
            {item.is_external && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                <ExternalLink className="w-3 h-3" />
                External
              </span>
            )}
            {item.children && item.children.length === 1 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded-full">
                Single Child → Direct Link
              </span>
            )}
            {item.children && item.children.length > 1 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                Dropdown ({item.children.length} items)
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {item.is_external ? item.external_url : item.href}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleActive(item.id, item.is_active)}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            title={item.is_active ? 'Hide' : 'Show'}
          >
            {item.is_active ? (
              <Eye className="w-4 h-4 text-green-600" />
            ) : (
              <EyeOff className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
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

      {/* Children */}
      {item.children && item.children.length > 0 && isExpanded && (
        <div className="ml-8 mt-2 space-y-2">
          {item.children.map((child) => (
            <div key={child.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
              <div className="w-4 h-4" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground text-sm">{child.title}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{child.href}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onEdit(child)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                  title="Edit"
                >
                  <Edit className="w-3 h-3 text-muted-foreground" />
                </button>
                <button
                  onClick={() => onDelete(child.id)}
                  className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3 text-destructive" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Menu Tree Component
interface MenuTreeProps {
  items: NavigationMenuItem[]
  expandedItems: Set<string>
  onToggleExpand: (id: string) => void
  onEdit: (menu: NavigationMenuItem) => void
  onDelete: (id: string) => void
  onToggleActive: (id: string, isActive: boolean) => void
}

function MenuTree({
  items,
  expandedItems,
  onToggleExpand,
  onEdit,
  onDelete,
  onToggleActive,
}: MenuTreeProps) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <SortableMenuItem
          key={item.id}
          item={item}
          isExpanded={expandedItems.has(item.id)}
          onToggleExpand={onToggleExpand}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleActive={onToggleActive}
        />
      ))}
    </div>
  )
}

// Menu Form Modal Component
interface MenuFormModalProps {
  menu: NavigationMenuItem | null
  parentOptions: NavigationMenuItem[]
  onSave: (data: MenuFormData) => void
  onCancel: () => void
  isSaving: boolean
}

function MenuFormModal({ menu, parentOptions, onSave, onCancel, isSaving }: MenuFormModalProps) {
  const [formData, setFormData] = useState<MenuFormData>({
    title: menu?.title || '',
    slug: menu?.slug || '',
    menuType: menu?.is_external ? 'external' : 'page',
    parent: menu?.parent || '',
    href: menu?.href || '',
    externalUrl: menu?.external_url || '',
    openInNewTab: menu?.open_in_new_tab || false,
    showInNavigation: menu?.show_in_navigation ?? true,
    showInFooter: menu?.show_in_footer ?? false,
    displayOrder: menu?.display_order || 0
  })

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    setFormData(prev => ({
      ...prev,
      title,
      slug: title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {menu ? 'Edit Menu Item' : 'Add Menu Item'}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            disabled={isSaving}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-foreground mb-2">
              Title *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleTitleChange}
              required
              disabled={isSaving}
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="e.g., About Us"
            />
          </div>

          {/* Slug */}
          <div>
            <label htmlFor="slug" className="block text-sm font-medium text-foreground mb-2">
              Slug *
            </label>
            <input
              type="text"
              id="slug"
              name="slug"
              value={formData.slug}
              onChange={handleChange}
              required
              disabled={isSaving}
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="about-us"
            />
            <p className="text-xs text-muted-foreground mt-1">
              URL-friendly version of the title
            </p>
          </div>

          {/* Menu Type */}
          <div>
            <label htmlFor="menuType" className="block text-sm font-medium text-foreground mb-2">
              Menu Type *
            </label>
            <select
              id="menuType"
              name="menuType"
              value={formData.menuType}
              onChange={handleChange}
              disabled={isSaving}
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="page">Internal Page</option>
              <option value="external">External Link</option>
            </select>
          </div>

          {/* Parent Menu */}
          <div>
            <label htmlFor="parent" className="block text-sm font-medium text-foreground mb-2">
              Parent Menu
            </label>
            <select
              id="parent"
              name="parent"
              value={formData.parent}
              onChange={handleChange}
              disabled={isSaving}
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">None (Top Level)</option>
              {parentOptions.map(option => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              Select a parent to make this a submenu item
            </p>
          </div>

          {/* Conditional Fields */}
          {formData.menuType === 'external' ? (
            <>
              {/* External URL */}
              <div>
                <label htmlFor="externalUrl" className="block text-sm font-medium text-foreground mb-2">
                  External URL *
                </label>
                <input
                  type="url"
                  id="externalUrl"
                  name="externalUrl"
                  value={formData.externalUrl}
                  onChange={handleChange}
                  required
                  disabled={isSaving}
                  className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="https://example.com"
                />
              </div>

              {/* Open in New Tab */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="openInNewTab"
                  name="openInNewTab"
                  checked={formData.openInNewTab}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-4 h-4 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
                />
                <label htmlFor="openInNewTab" className="text-sm text-foreground">
                  Open in new tab
                </label>
              </div>
            </>
          ) : (
            <>
              {/* Internal Path */}
              <div>
                <label htmlFor="href" className="block text-sm font-medium text-foreground mb-2">
                  Internal Path *
                </label>
                <input
                  type="text"
                  id="href"
                  name="href"
                  value={formData.href}
                  onChange={handleChange}
                  required
                  disabled={isSaving}
                  className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="/about-us"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  The route path for this page
                </p>
              </div>
            </>
          )}

          {/* Display Options */}
          <div className="space-y-3 pt-4 border-t border-border">
            <h3 className="text-sm font-semibold text-foreground">Display Options</h3>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showInNavigation"
                name="showInNavigation"
                checked={formData.showInNavigation}
                onChange={handleChange}
                disabled={isSaving}
                className="w-4 h-4 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
              />
              <label htmlFor="showInNavigation" className="text-sm text-foreground">
                Show in navigation menu
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showInFooter"
                name="showInFooter"
                checked={formData.showInFooter}
                onChange={handleChange}
                disabled={isSaving}
                className="w-4 h-4 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
              />
              <label htmlFor="showInFooter" className="text-sm text-foreground">
                Show in footer
              </label>
            </div>
          </div>

          {/* Display Order */}
          <div>
            <label htmlFor="displayOrder" className="block text-sm font-medium text-foreground mb-2">
              Display Order
            </label>
            <input
              type="number"
              id="displayOrder"
              name="displayOrder"
              value={formData.displayOrder}
              onChange={handleChange}
              disabled={isSaving}
              className="w-full px-4 py-2 border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="0"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Lower numbers appear first (0 = auto)
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="px-4 py-2 border border-input rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{menu ? 'Update' : 'Create'} Menu Item</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
