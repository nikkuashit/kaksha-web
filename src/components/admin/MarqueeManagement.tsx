import { useState, useEffect } from 'react'
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  X,
  Save,
  MessageSquare,
  Eye,
  EyeOff,
  GripVertical,
  Link as LinkIcon,
  Calendar
} from 'lucide-react'
import { toast } from 'sonner'
import Swal from 'sweetalert2'
import { marqueeApi, Marquee, MarqueeCreateInput, MarqueeUpdateInput } from '../../services/api/marqueeApi'

interface MarqueeFormModalProps {
  marquee: Marquee | null
  onSave: () => void
  onCancel: () => void
}

function MarqueeFormModal({ marquee, onSave, onCancel }: MarqueeFormModalProps) {
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    text: marquee?.text || '',
    link: marquee?.link || '',
    display_order: marquee?.display_order || 0,
    is_active: marquee?.is_active ?? true,
    start_date: marquee?.start_date
      ? new Date(marquee.start_date).toISOString().slice(0, 16)
      : '',
    end_date: marquee?.end_date
      ? new Date(marquee.end_date).toISOString().slice(0, 16)
      : ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (marquee) {
        const updateData: MarqueeUpdateInput = {
          text: formData.text,
          link: formData.link,
          display_order: formData.display_order,
          is_active: formData.is_active,
          start_date: formData.start_date || null,
          end_date: formData.end_date || null
        }
        await marqueeApi.updateMarquee(marquee.id, updateData)
        toast.success('Marquee updated successfully')
      } else {
        const createData: MarqueeCreateInput = {
          text: formData.text,
          link: formData.link,
          display_order: formData.display_order,
          is_active: formData.is_active,
          start_date: formData.start_date || undefined,
          end_date: formData.end_date || undefined
        }
        await marqueeApi.createMarquee(createData)
        toast.success('Marquee created successfully')
      }
      onSave()
    } catch (error) {
      console.error('Error saving marquee:', error)
      toast.error('Failed to save marquee. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {marquee ? 'Edit Marquee' : 'Add New Marquee'}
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
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Announcement Text *</label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                rows={3}
                required
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Enter the scrolling announcement text..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Link (optional)</label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  disabled={saving}
                  className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="/admissions or https://..."
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Users can click on the marquee to navigate to this link
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Start Date (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">End Date (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground -mt-4">
              Leave empty to show the marquee indefinitely
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Display Order</label>
                <input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value, 10) || 0 })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    disabled={saving}
                    className="w-4 h-4 rounded border-border text-primary"
                  />
                  <span className="text-sm text-foreground">Active</span>
                </label>
              </div>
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

export function MarqueeManagement() {
  const [marquees, setMarquees] = useState<Marquee[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingMarquee, setEditingMarquee] = useState<Marquee | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchMarquees = async () => {
    try {
      setLoading(true)
      const data = await marqueeApi.getMarquees()
      setMarquees(data)
    } catch (error) {
      console.error('Error fetching marquees:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMarquees()
  }, [])

  const handleAdd = () => {
    setEditingMarquee(null)
    setShowModal(true)
  }

  const handleEdit = (marquee: Marquee) => {
    setEditingMarquee(marquee)
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Delete Marquee?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    })

    if (!result.isConfirmed) {return}

    setDeletingId(id)
    try {
      await marqueeApi.deleteMarquee(id)
      await fetchMarquees()
      toast.success('Marquee deleted successfully')
    } catch (error) {
      console.error('Error deleting marquee:', error)
      toast.error('Failed to delete marquee')
    } finally {
      setDeletingId(null)
    }
  }

  const handleToggleActive = async (marquee: Marquee) => {
    try {
      await marqueeApi.updateMarquee(marquee.id, { is_active: !marquee.is_active })
      await fetchMarquees()
    } catch (error) {
      console.error('Error toggling marquee:', error)
    }
  }

  const handleSave = () => {
    setShowModal(false)
    setEditingMarquee(null)
    fetchMarquees()
  }

  const handleCancel = () => {
    setShowModal(false)
    setEditingMarquee(null)
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) {return null}
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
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
          <h1 className="text-2xl font-bold text-foreground">Marquee Management</h1>
          <p className="text-muted-foreground mt-1">Manage scrolling announcements displayed on the landing page</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Marquee
        </button>
      </div>

      {marquees.length === 0 ? (
        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No marquee messages yet</h3>
          <p className="text-muted-foreground mb-4">Add your first scrolling announcement</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Marquee
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="grid gap-4 p-4">
            {marquees.map((marquee) => (
              <div
                key={marquee.id}
                className={`flex items-start gap-4 p-4 border rounded-lg ${
                  marquee.is_active ? 'border-border' : 'border-muted bg-muted/30'
                }`}
              >
                <div className="cursor-grab text-muted-foreground mt-1">
                  <GripVertical className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-foreground line-clamp-2">{marquee.text}</p>
                    {marquee.is_new && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-100 text-yellow-700 border border-yellow-300">
                        NEW
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      marquee.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {marquee.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {marquee.link && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <LinkIcon className="w-3 h-3" />
                        {marquee.link}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      Created: {formatDate(marquee.created_at)}
                    </span>
                    {(marquee.start_date || marquee.end_date) && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {marquee.start_date && formatDate(marquee.start_date)}
                        {marquee.start_date && marquee.end_date && ' - '}
                        {marquee.end_date && formatDate(marquee.end_date)}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      Order: {marquee.display_order}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(marquee)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={marquee.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {marquee.is_active ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(marquee)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(marquee.id)}
                    disabled={deletingId === marquee.id}
                    className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                    title="Delete"
                  >
                    {deletingId === marquee.id ? (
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
        <MarqueeFormModal
          marquee={editingMarquee}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
