/**
 * Circulars Management Page
 * Create, edit, and publish circulars with PDF attachments
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import {
  useCirculars,
  useDeleteCircular,
  usePublishCircular,
} from '../../../hooks/useCommunications'
import {
  Plus,
  Search,
  FileText,
  Download,
  Edit,
  Trash2,
  Send,
  XCircle,
  AlertCircle,
  Calendar,
  Users,
  CheckCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Circular, CircularCategory } from '../../../types/communications.types'

export const Route = createFileRoute('/admin/communications/circulars')({
  component: CircularsManager,
})

function CircularsManager() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<CircularCategory | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')

  const [selectedCircular, setSelectedCircular] = useState<Circular | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const params = {
    search: search || undefined,
    category: categoryFilter || undefined,
    is_published: statusFilter === 'all' ? undefined : statusFilter === 'published',
  }
  const { data, isLoading, error } = useCirculars(params)

  const circulars = data?.results || []

  const deleteMutation = useDeleteCircular()
  const publishMutation = usePublishCircular()

  const handlePublish = async (circular: Circular) => {
    try {
      await publishMutation.mutateAsync({
        id: circular.id,
        data: { publish: !circular.is_published },
      })
      toast.success(
        circular.is_published ? 'Circular unpublished successfully' : 'Circular published successfully'
      )
    } catch (err) {
      toast.error('Failed to update circular')
    }
  }

  const handleDelete = async () => {
    if (!selectedCircular) return

    try {
      await deleteMutation.mutateAsync(selectedCircular.id)
      toast.success('Circular deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedCircular(null)
    } catch (err) {
      toast.error('Failed to delete circular')
    }
  }

  const categoryOptions: { value: CircularCategory; label: string }[] = [
    { value: 'general', label: 'General' },
    { value: 'academic', label: 'Academic' },
    { value: 'administrative', label: 'Administrative' },
    { value: 'fee', label: 'Fee' },
    { value: 'exam', label: 'Exam' },
    { value: 'event', label: 'Event' },
    { value: 'policy', label: 'Policy' },
  ]

  const getCategoryBadgeColor = (category: CircularCategory) => {
    switch (category) {
      case 'academic':
        return 'bg-blue-100 text-blue-700'
      case 'fee':
        return 'bg-green-100 text-green-700'
      case 'exam':
        return 'bg-purple-100 text-purple-700'
      case 'event':
        return 'bg-yellow-100 text-yellow-700'
      case 'policy':
        return 'bg-red-100 text-red-700'
      case 'administrative':
        return 'bg-orange-100 text-orange-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Circulars</h1>
            <p className="text-muted-foreground">Manage and publish school circulars</p>
          </div>
          <button
            onClick={() => toast.info('Create circular modal coming soon')}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Circular
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search circulars..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CircularCategory | '')}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Categories</option>
              {categoryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              <p className="text-sm text-destructive">Failed to load circulars</p>
            </div>
          </div>
        )}

        {/* Circulars List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg border border-border p-6">
                  <div className="space-y-3 animate-pulse">
                    <div className="h-6 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : circulars.length === 0 ? (
            <div className="bg-white rounded-lg border border-border p-12 text-center">
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No circulars found</h3>
              <p className="text-sm text-muted-foreground">Create your first circular to get started</p>
            </div>
          ) : (
            circulars.map((circular) => (
              <div
                key={circular.id}
                className="bg-white rounded-lg border border-border p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      <h3 className="text-lg font-semibold text-foreground truncate">
                        {circular.title}
                      </h3>
                      <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                        {circular.circular_number}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${getCategoryBadgeColor(circular.category)}`}
                      >
                        {circular.category_display}
                      </span>
                      {circular.is_published ? (
                        <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                          Published
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                          Draft
                        </span>
                      )}
                    </div>

                    {circular.description && (
                      <p className="text-sm text-muted-foreground mb-3">{circular.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                      <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {circular.target_audience_display}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(circular.issue_date).toLocaleDateString()}
                      </div>
                      {circular.requires_acknowledgment && (
                        <div className="flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {circular.acknowledgment_count} / {circular.total_recipients} acknowledged
                        </div>
                      )}
                    </div>

                    {circular.pdf_url && (
                      <a
                        href={circular.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePublish(circular)}
                      disabled={publishMutation.isPending}
                      className={`p-2 rounded-lg transition-colors ${
                        circular.is_published
                          ? 'text-yellow-600 hover:bg-yellow-50'
                          : 'text-green-600 hover:bg-green-50'
                      }`}
                      title={circular.is_published ? 'Unpublish' : 'Publish'}
                    >
                      {circular.is_published ? <XCircle className="w-5 h-5" /> : <Send className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => toast.info('Edit circular modal coming soon')}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCircular(circular)
                        setIsDeleteDialogOpen(true)
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {isDeleteDialogOpen && selectedCircular && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Circular</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Are you sure you want to delete "{selectedCircular.title}"? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setIsDeleteDialogOpen(false)
                  setSelectedCircular(null)
                }}
                className="px-4 py-2 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
