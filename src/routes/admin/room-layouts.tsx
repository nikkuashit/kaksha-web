/**
 * Admin Room Layouts Management Page
 * CRUD interface for managing reusable room layout templates
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { ConfirmDialog } from '../../components/shared'
import {
  Plus,
  RefreshCw,
  LayoutGrid,
  Edit,
  Trash2,
  Copy,
  Layers,
} from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../services/api/academicsApi'
import type { RoomLayout } from '../../services/api/academicsApi'
import { RoomLayoutModal } from '../../components/admin/sections/RoomLayoutModal'

export const Route = createFileRoute('/admin/room-layouts')({
  component: RoomLayoutsManager,
})

function RoomLayoutsManager() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingLayout, setEditingLayout] = useState<RoomLayout | undefined>()
  const [deletingLayout, setDeletingLayout] = useState<RoomLayout | null>(null)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['room-layouts'],
    queryFn: () => academicsService.getRoomLayouts(),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => academicsService.deleteRoomLayout(id),
    onSuccess: () => {
      toast.success('Layout deleted')
      queryClient.invalidateQueries({ queryKey: ['room-layouts'] })
      setDeletingLayout(null)
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'Failed to delete layout')
    },
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => academicsService.duplicateRoomLayout(id),
    onSuccess: () => {
      toast.success('Layout duplicated')
      queryClient.invalidateQueries({ queryKey: ['room-layouts'] })
    },
    onError: () => {
      toast.error('Failed to duplicate layout')
    },
  })

  const layouts = data?.results || []

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Room Layouts</h1>
            <p className="text-muted-foreground">
              Manage reusable room layout templates for seating arrangements
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="p-2.5 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-5 h-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => {
                setEditingLayout(undefined)
                setShowModal(true)
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create Layout
            </button>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-border p-6 animate-pulse">
                <div className="h-5 bg-muted/50 rounded w-2/3 mb-3" />
                <div className="h-4 bg-muted/30 rounded w-1/2 mb-4" />
                <div className="h-20 bg-muted/20 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && layouts.length === 0 && (
          <div className="bg-white rounded-xl border border-border p-12 text-center">
            <LayoutGrid className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No room layouts</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first room layout template to get started with seating arrangements.
            </p>
            <button
              onClick={() => {
                setEditingLayout(undefined)
                setShowModal(true)
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90"
            >
              <Plus className="w-4 h-4" />
              Create Layout
            </button>
          </div>
        )}

        {/* Layout Cards Grid */}
        {!isLoading && layouts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {layouts.map((layout) => (
              <div
                key={layout.id}
                className="bg-white rounded-xl border border-border p-5 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <LayoutGrid className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{layout.name}</h3>
                      {layout.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">{layout.description}</p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      layout.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {layout.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center p-2 bg-gray-50 rounded-lg">
                    <p className="text-lg font-bold text-foreground">{layout.rows}×{layout.columns}</p>
                    <p className="text-[10px] text-muted-foreground">Grid Size</p>
                  </div>
                  <div className="text-center p-2 bg-blue-50 rounded-lg">
                    <p className="text-lg font-bold text-blue-600">{layout.total_seats}</p>
                    <p className="text-[10px] text-muted-foreground">Total Seats</p>
                  </div>
                  <div className="text-center p-2 bg-purple-50 rounded-lg">
                    <p className="text-lg font-bold text-purple-600">{layout.sections_count || 0}</p>
                    <p className="text-[10px] text-muted-foreground">Sections</p>
                  </div>
                </div>

                {/* Mini Grid Preview */}
                <div className="mb-4 p-2 bg-gray-50 rounded-lg">
                  <div
                    className="grid gap-0.5 mx-auto"
                    style={{
                      gridTemplateColumns: `repeat(${layout.columns}, 1fr)`,
                      maxWidth: '200px',
                    }}
                  >
                    {layout.desks?.map((desk, i) => (
                      <div
                        key={i}
                        className={`h-3 rounded-sm ${
                          !desk.is_active
                            ? 'bg-gray-300'
                            : desk.capacity === 1
                              ? 'bg-blue-300'
                              : desk.capacity === 2
                                ? 'bg-green-300'
                                : 'bg-purple-300'
                        }`}
                      />
                    )) ?? (
                      Array.from({ length: layout.rows * layout.columns }, (_, i) => (
                        <div key={i} className="h-3 rounded-sm bg-green-300" />
                      ))
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 border-t border-border pt-3">
                  <button
                    onClick={() => {
                      setEditingLayout(layout)
                      setShowModal(true)
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => duplicateMutation.mutate(layout.id)}
                    disabled={duplicateMutation.isPending}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicate
                  </button>
                  <button
                    onClick={() => setDeletingLayout(layout)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Modal */}
        {showModal && (
          <RoomLayoutModal
            layout={editingLayout}
            onClose={() => {
              setShowModal(false)
              setEditingLayout(undefined)
            }}
            onCreated={() => {
              setShowModal(false)
              setEditingLayout(undefined)
              queryClient.invalidateQueries({ queryKey: ['room-layouts'] })
            }}
          />
        )}

        {/* Delete Confirmation */}
        <ConfirmDialog
          isOpen={!!deletingLayout}
          title="Delete Room Layout"
          message={`Are you sure you want to delete "${deletingLayout?.name}"? ${
            (deletingLayout?.sections_count || 0) > 0
              ? `This layout is used by ${deletingLayout?.sections_count} section(s). You must unassign it first.`
              : 'This action cannot be undone.'
          }`}
          confirmText="Delete"
          variant="danger"
          isLoading={deleteMutation.isPending}
          onConfirm={() => deletingLayout && deleteMutation.mutate(deletingLayout.id)}
          onClose={() => setDeletingLayout(null)}
        />
      </div>
    </AdminLayout>
  )
}
