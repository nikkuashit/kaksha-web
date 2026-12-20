/**
 * Announcements Management Page
 * Create, edit, and publish announcements
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import {
  useAnnouncements,
  useDeleteAnnouncement,
  usePublishAnnouncement,
} from '../../../hooks/useCommunications'
import {
  Plus,
  Search,
  Megaphone,
  Eye,
  Edit,
  Trash2,
  Send,
  XCircle,
  AlertCircle,
  Calendar,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { AnnouncementFormModal, AttachmentLinks } from '../../../components/admin/AnnouncementFormModal'
import type {
  Announcement,
  AnnouncementType,
  Priority,
} from '../../../types/communications.types'

export const Route = createFileRoute('/admin/communications/announcements')({
  component: AnnouncementsManager,
})

function AnnouncementsManager() {
  // Filters
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<AnnouncementType | ''>('')
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  // Fetch announcements
  const params = {
    search: search || undefined,
    type: typeFilter || undefined,
    priority: priorityFilter || undefined,
    is_published: statusFilter === 'all' ? undefined : statusFilter === 'published',
  }
  const { data, isLoading, error } = useAnnouncements(params)

  const announcements = data?.results || []

  // Mutations
  const deleteMutation = useDeleteAnnouncement()
  const publishMutation = usePublishAnnouncement()

  const handlePublish = async (announcement: Announcement) => {
    try {
      await publishMutation.mutateAsync({
        id: announcement.id,
        data: { publish: !announcement.is_published },
      })
      toast.success(
        announcement.is_published
          ? 'Announcement unpublished successfully'
          : 'Announcement published successfully'
      )
    } catch (err) {
      toast.error('Failed to update announcement')
    }
  }

  const handleDelete = async () => {
    if (!selectedAnnouncement) {return}

    try {
      await deleteMutation.mutateAsync(selectedAnnouncement.id)
      toast.success('Announcement deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedAnnouncement(null)
    } catch (err) {
      toast.error('Failed to delete announcement')
    }
  }

  const typeOptions: { value: AnnouncementType; label: string }[] = [
    { value: 'general', label: 'General' },
    { value: 'academic', label: 'Academic' },
    { value: 'event', label: 'Event' },
    { value: 'emergency', label: 'Emergency' },
  ]

  const priorityOptions: { value: Priority; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ]

  const getPriorityBadgeColor = (priority: Priority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-700'
      case 'high':
        return 'bg-orange-100 text-orange-700'
      case 'medium':
        return 'bg-blue-100 text-blue-700'
      case 'low':
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getTypeBadgeColor = (type: AnnouncementType) => {
    switch (type) {
      case 'emergency':
        return 'bg-red-100 text-red-700'
      case 'academic':
        return 'bg-blue-100 text-blue-700'
      case 'event':
        return 'bg-green-100 text-green-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Announcements</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">Create and manage school announcements</p>
          </div>
          <button
            onClick={() => {
              setSelectedAnnouncement(null)
              setIsModalOpen(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Announcement
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search announcements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AnnouncementType | '')}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Types</option>
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
              className="px-3.5 py-2.5 border border-border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Priorities</option>
              {priorityOptions.map((opt) => (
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
              <p className="text-sm text-destructive">Failed to load announcements</p>
            </div>
          </div>
        )}

        {/* Announcements List */}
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
          ) : announcements.length === 0 ? (
            <div className="bg-white rounded-lg border border-border p-12 text-center">
              <Megaphone className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No announcements found</h3>
              <p className="text-sm text-muted-foreground">
                Create your first announcement to get started
              </p>
            </div>
          ) : (
            announcements.map((announcement) => (
              <div
                key={announcement.id}
                className="bg-white rounded-lg border border-border p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-foreground truncate">
                        {announcement.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${getTypeBadgeColor(announcement.announcement_type)}`}
                      >
                        {announcement.announcement_type_display}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityBadgeColor(announcement.priority)}`}
                      >
                        {announcement.priority_display}
                      </span>
                      {announcement.is_published ? (
                        <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                          Published
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {announcement.content}
                    </p>
                    <AttachmentLinks items={announcement.attachments} />
                    <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3">
                      <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {announcement.target_audience_display}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(announcement.publish_date ?? announcement.created_at).toLocaleDateString(intlLocale())}
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {announcement.view_count} views
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePublish(announcement)}
                      disabled={publishMutation.isPending}
                      className={`p-2 rounded-lg transition-colors ${
                        announcement.is_published
                          ? 'text-yellow-600 hover:bg-yellow-50'
                          : 'text-green-600 hover:bg-green-50'
                      }`}
                      title={announcement.is_published ? 'Unpublish' : 'Publish'}
                    >
                      {announcement.is_published ? (
                        <XCircle className="w-5 h-5" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedAnnouncement(announcement)
                        setIsModalOpen(true)
                      }}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedAnnouncement(announcement)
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

      {isModalOpen && (
        <AnnouncementFormModal
          key={selectedAnnouncement?.id ?? 'new'}
          announcement={selectedAnnouncement}
          onClose={() => {
            setIsModalOpen(false)
            setSelectedAnnouncement(null)
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {isDeleteDialogOpen && selectedAnnouncement && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Delete Announcement</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Are you sure you want to delete "{selectedAnnouncement.title}"? This action cannot be
              undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setIsDeleteDialogOpen(false)
                  setSelectedAnnouncement(null)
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
