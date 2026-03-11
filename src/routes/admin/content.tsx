import { createFileRoute } from '@tanstack/react-router'
import { toast } from 'sonner'
import Swal from 'sweetalert2'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  Plus,
  Eye,
  Loader2,
  ChevronDown,
  ExternalLink,
  FileText,
  Link as LinkIcon,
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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  useAdminNavigationMenus,
  useCreateMenu,
  useUpdateMenu,
  useDeleteMenu,
  useToggleMenuActive,
  useReorderMenus,
} from '../../hooks/useNavigationMenus'
import type { NavigationMenuItem } from '../../services/api/navigationMenuService'
import { ContentFormModal } from '../../components/admin/ContentFormModal'
import { SortableMenuItem } from '../../components/admin/SortableMenuItem'

export const Route = createFileRoute('/admin/content')({
  component: ContentManager,
})

function ContentManager() {
  const token = localStorage.getItem('token') || ''

  const { data: apiMenus, isLoading, error } = useAdminNavigationMenus(token)
  const createMenu = useCreateMenu()
  const updateMenu = useUpdateMenu()
  const deleteMenu = useDeleteMenu()
  const toggleActive = useToggleMenuActive()
  const reorderMenus = useReorderMenus()

  const [menus, setMenus] = useState<NavigationMenuItem[]>([])
  const [isCreating, setIsCreating] = useState(false)
  const [editingMenu, setEditingMenu] = useState<NavigationMenuItem | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (apiMenus) {
      setMenus(apiMenus)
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
    const result = await Swal.fire({
      title: 'Delete Page?',
      text: 'This will also delete associated content. This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    })

    if (!result.isConfirmed) return

    try {
      await deleteMenu.mutateAsync({ id, token })
      toast.success('Page deleted successfully')
    } catch (error) {
      console.error('Error deleting page:', error)
      toast.error('Failed to delete page')
    }
  }

  const handleToggleActive = async (id: string, isActive: boolean) => {
    await toggleActive.mutateAsync({ id, isActive: !isActive, token })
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

    const newMenus = arrayMove(menus, oldIndex, newIndex)
    setMenus(newMenus)

    const reorderItems = newMenus.map((menu, index) => ({
      id: menu.id,
      display_order: index + 1
    }))

    try {
      await reorderMenus.mutateAsync({ items: reorderItems, token })
    } catch (error) {
      setMenus(menus)
      toast.error('Failed to reorder menus')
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
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="bg-destructive/10 border border-destructive rounded-lg p-6 text-center">
          <p className="text-destructive font-semibold">Error loading content</p>
          <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">Content Manager</h2>
            <p className="text-muted-foreground">Manage your website pages and navigation</p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Page</span>
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{menus.length}</p>
                <p className="text-sm text-muted-foreground">Total Items</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{menus.filter(m => m.is_active).length}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <ExternalLink className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{menus.filter(m => m.is_external).length}</p>
                <p className="text-sm text-muted-foreground">External Links</p>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Behavior Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">How Navigation Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-blue-800">
            <div className="flex items-center gap-2">
              <LinkIcon className="w-4 h-4" />
              <span><strong>Single Child:</strong> Direct link to page</span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronDown className="w-4 h-4" />
              <span><strong>Multiple Children:</strong> Dropdown menu</span>
            </div>
            <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4" />
              <span><strong>External:</strong> Opens in new tab</span>
            </div>
          </div>
        </div>

        {/* Content Structure */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground">Site Structure</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Drag to reorder. Click edit to modify page content and navigation settings.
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
                <div className="space-y-2">
                  {menus.map((item) => (
                    <SortableMenuItem
                      key={item.id}
                      item={item}
                      isExpanded={expandedItems.has(item.id)}
                      onToggleExpand={toggleExpand}
                      onEdit={setEditingMenu}
                      onDelete={handleDelete}
                      onToggleActive={handleToggleActive}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {menus.length === 0 && (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No pages yet. Create your first page to get started.</p>
              </div>
            )}
          </div>
        </div>

        {/* Create/Edit Modal */}
        {(isCreating || editingMenu) && (
          <ContentFormModal
            key={editingMenu?.id || 'new'}
            menu={editingMenu}
            parentOptions={menus.filter(m => !m.parent)}
            token={token}
            onSave={async () => {
              setIsCreating(false)
              setEditingMenu(null)
            }}
            onCancel={() => {
              setIsCreating(false)
              setEditingMenu(null)
            }}
            createMenu={createMenu}
            updateMenu={updateMenu}
          />
        )}
      </div>
    </AdminLayout>
  )
}
