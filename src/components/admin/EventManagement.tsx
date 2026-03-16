import { useState, useEffect } from 'react'
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  X,
  Save,
  CalendarDays,
  Eye,
  EyeOff,
  Star,
  MapPin,
  Clock,
  Users
} from 'lucide-react'
import { toast } from 'sonner'
import Swal from 'sweetalert2'
import { eventApi, Event, EventCreateInput, EventUpdateInput, EventType } from '../../services/api/eventApi'
import { CoverImageUpload } from './CoverImageUpload'

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'academic', label: 'Academic' },
  { value: 'sports', label: 'Sports' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'other', label: 'Other' }
]

interface EventFormModalProps {
  event: Event | null
  onSave: () => void
  onCancel: () => void
}

function EventFormModal({ event, onSave, onCancel }: EventFormModalProps) {
  const [saving, setSaving] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(event?.featured_image || null)

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  const [formData, setFormData] = useState({
    title: event?.title || '',
    slug: event?.slug || '',
    description: event?.description || '',
    event_type: event?.event_type || 'academic' as EventType,
    start_date: event?.start_date
      ? new Date(event.start_date).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
    end_date: event?.end_date
      ? new Date(event.end_date).toISOString().slice(0, 16)
      : new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
    location: event?.location || '',
    is_published: event?.is_published ?? false,
    is_featured: event?.is_featured ?? false,
    max_participants: event?.max_participants || null,
    registration_required: event?.registration_required ?? false
  })

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    setFormData(prev => ({
      ...prev,
      title,
      slug: event ? prev.slug : generateSlug(title)
    }))
  }

  const handleImageChange = (file: File) => {
    setImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleImageRemove = () => {
    setImageFile(null)
    setImagePreview(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (event) {
        const updateData: EventUpdateInput = {
          title: formData.title,
          slug: formData.slug,
          description: formData.description,
          event_type: formData.event_type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          location: formData.location,
          is_published: formData.is_published,
          is_featured: formData.is_featured,
          max_participants: formData.max_participants,
          registration_required: formData.registration_required
        }
        if (imageFile) {
          updateData.featured_image = imageFile
        } else if (!imagePreview && event.featured_image) {
          updateData.featured_image = null
        }
        await eventApi.updateEvent(event.slug, updateData)
        toast.success('Event updated successfully')
      } else {
        const createData: EventCreateInput = {
          title: formData.title,
          slug: formData.slug,
          description: formData.description,
          event_type: formData.event_type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          location: formData.location,
          is_published: formData.is_published,
          is_featured: formData.is_featured,
          max_participants: formData.max_participants,
          registration_required: formData.registration_required
        }
        if (imageFile) {
          createData.featured_image = imageFile
        }
        await eventApi.createEvent(createData)
        toast.success('Event created successfully')
      }
      onSave()
    } catch (error) {
      console.error('Error saving event:', error)
      toast.error('Failed to save event. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {event ? 'Edit Event' : 'Add New Event'}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
            disabled={saving}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            <CoverImageUpload
              imagePreview={imagePreview}
              onImageChange={handleImageChange}
              onImageRemove={handleImageRemove}
              disabled={saving}
              label="Featured Image"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={handleTitleChange}
                  required
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Event title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Slug *</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  required
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="event-slug"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Event Type *</label>
                <select
                  value={formData.event_type}
                  onChange={(e) => setFormData({ ...formData, event_type: e.target.value as EventType })}
                  required
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {EVENT_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Event venue"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Description *</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                required
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Event description..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Start Date & Time *</label>
                <input
                  type="datetime-local"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  required
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">End Date & Time *</label>
                <input
                  type="datetime-local"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  required
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Max Participants</label>
                <input
                  type="number"
                  value={formData.max_participants || ''}
                  onChange={(e) => setFormData({ ...formData, max_participants: e.target.value ? parseInt(e.target.value, 10) : null })}
                  disabled={saving}
                  min={0}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Leave empty for unlimited"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.registration_required}
                    onChange={(e) => setFormData({ ...formData, registration_required: e.target.checked })}
                    disabled={saving}
                    className="w-4 h-4 rounded border-border text-primary"
                  />
                  <span className="text-sm text-foreground">Registration Required</span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_published}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                  disabled={saving}
                  className="w-4 h-4 rounded border-border text-primary"
                />
                <span className="text-sm text-foreground">Published</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  disabled={saving}
                  className="w-4 h-4 rounded border-border text-primary"
                />
                <span className="text-sm text-foreground">Featured</span>
              </label>
            </div>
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
              disabled={saving}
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

export function EventManagement() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null)

  const fetchEvents = async () => {
    try {
      setLoading(true)
      const data = await eventApi.getEvents()
      setEvents(data)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  const handleAdd = () => {
    setEditingEvent(null)
    setShowModal(true)
  }

  const handleEdit = (event: Event) => {
    setEditingEvent(event)
    setShowModal(true)
  }

  const handleDelete = async (slug: string) => {
    const result = await Swal.fire({
      title: 'Delete Event?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    })

    if (!result.isConfirmed) {return}

    setDeletingSlug(slug)
    try {
      await eventApi.deleteEvent(slug)
      await fetchEvents()
      toast.success('Event deleted successfully')
    } catch (error) {
      console.error('Error deleting event:', error)
      toast.error('Failed to delete event')
    } finally {
      setDeletingSlug(null)
    }
  }

  const handleTogglePublished = async (event: Event) => {
    try {
      await eventApi.togglePublished(event)
      await fetchEvents()
    } catch (error) {
      console.error('Error toggling event:', error)
    }
  }

  const handleToggleFeatured = async (event: Event) => {
    try {
      await eventApi.toggleFeatured(event)
      await fetchEvents()
    } catch (error) {
      console.error('Error toggling featured:', error)
    }
  }

  const handleSave = () => {
    setShowModal(false)
    setEditingEvent(null)
    fetchEvents()
  }

  const handleCancel = () => {
    setShowModal(false)
    setEditingEvent(null)
  }

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getEventTypeBadge = (type: EventType) => {
    const colors: Record<EventType, string> = {
      academic: 'bg-blue-100 text-blue-700',
      sports: 'bg-green-100 text-green-700',
      cultural: 'bg-purple-100 text-purple-700',
      holiday: 'bg-red-100 text-red-700',
      other: 'bg-gray-100 text-gray-700'
    }
    return colors[type] || colors.other
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Event Management</h1>
          <p className="text-muted-foreground mt-1">Manage school events and activities</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Event
        </button>
      </div>

      {events.length === 0 ? (
        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <CalendarDays className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No events yet</h3>
          <p className="text-muted-foreground mb-4">Add your first school event</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="grid gap-4 p-4">
            {events.map((event) => (
              <div
                key={event.id}
                className={`flex items-center gap-4 p-4 border rounded-lg ${
                  event.is_published ? 'border-border' : 'border-muted bg-muted/30'
                }`}
              >
                <div className="w-24 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  {event.featured_image ? (
                    <img
                      src={event.featured_image}
                      alt={event.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <CalendarDays className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-foreground truncate">{event.title}</h3>
                    {event.is_new && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700 border border-yellow-300">
                        NEW
                      </span>
                    )}
                    {event.is_upcoming && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-300">
                        UPCOMING
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{event.description}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded ${getEventTypeBadge(event.event_type)}`}>
                      {EVENT_TYPES.find(t => t.value === event.event_type)?.label || event.event_type}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(event.start_date)}
                    </span>
                    {event.location && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        {event.location}
                      </span>
                    )}
                    {event.max_participants && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users className="w-3 h-3" />
                        Max: {event.max_participants}
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      event.is_published
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {event.is_published ? 'Published' : 'Draft'}
                    </span>
                    {event.is_featured && (
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                        Featured
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleFeatured(event)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={event.is_featured ? 'Remove from featured' : 'Mark as featured'}
                  >
                    <Star className={`w-4 h-4 ${event.is_featured ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`} />
                  </button>
                  <button
                    onClick={() => handleTogglePublished(event)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={event.is_published ? 'Unpublish' : 'Publish'}
                  >
                    {event.is_published ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(event)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(event.slug)}
                    disabled={deletingSlug === event.slug}
                    className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                    title="Delete"
                  >
                    {deletingSlug === event.slug ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4 text-destructive" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <EventFormModal
          event={editingEvent}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
