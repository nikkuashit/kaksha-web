import { useState, useEffect } from 'react'
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  X,
  Save,
  Image as ImageIcon,
  GripVertical,
  Eye,
  EyeOff
} from 'lucide-react'
import { toast } from 'sonner'
import Swal from 'sweetalert2'
import { sliderApi, Slider, SliderCreateInput, SliderUpdateInput } from '../../services/api/sliderApi'
import { CoverImageUpload } from './CoverImageUpload'

interface SliderFormModalProps {
  slider: Slider | null
  onSave: () => void
  onCancel: () => void
}

function SliderFormModal({ slider, onSave, onCancel }: SliderFormModalProps) {
  const [saving, setSaving] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(slider?.image || null)

  const [formData, setFormData] = useState({
    title: slider?.title || '',
    subtitle: slider?.subtitle || '',
    description: slider?.description || '',
    cta_text: slider?.cta_text || '',
    cta_link: slider?.cta_link || '',
    display_order: slider?.display_order || 0,
    is_active: slider?.is_active ?? true
  })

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
      if (slider) {
        const updateData: SliderUpdateInput = {
          title: formData.title,
          subtitle: formData.subtitle,
          description: formData.description,
          cta_text: formData.cta_text,
          cta_link: formData.cta_link,
          display_order: formData.display_order,
          is_active: formData.is_active
        }
        if (imageFile) {
          updateData.image = imageFile
        }
        await sliderApi.updateSlider(slider.id, updateData)
        toast.success('Slider updated successfully')
      } else {
        if (!imageFile) {
          toast.warning('Please select an image for the slider')
          setSaving(false)
          return
        }
        const createData: SliderCreateInput = {
          title: formData.title,
          subtitle: formData.subtitle,
          description: formData.description,
          image: imageFile,
          cta_text: formData.cta_text,
          cta_link: formData.cta_link,
          display_order: formData.display_order,
          is_active: formData.is_active
        }
        await sliderApi.createSlider(createData)
        toast.success('Slider created successfully')
      }
      onSave()
    } catch (error) {
      console.error('Error saving slider:', error)
      toast.error('Failed to save slider. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {slider ? 'Edit Slider' : 'Add New Slider'}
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
              label="Slider Image *"
            />

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Slider title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Subtitle</label>
              <input
                type="text"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Slider subtitle"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Brief description..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">CTA Button Text</label>
                <input
                  type="text"
                  value={formData.cta_text}
                  onChange={(e) => setFormData({ ...formData, cta_text: e.target.value })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="e.g., Learn More"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">CTA Link</label>
                <input
                  type="text"
                  value={formData.cta_link}
                  onChange={(e) => setFormData({ ...formData, cta_link: e.target.value })}
                  disabled={saving}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="/about"
                />
              </div>
            </div>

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

export function SliderManagement() {
  const [sliders, setSliders] = useState<Slider[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingSlider, setEditingSlider] = useState<Slider | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchSliders = async () => {
    try {
      setLoading(true)
      const data = await sliderApi.getSliders()
      setSliders(data)
    } catch (error) {
      console.error('Error fetching sliders:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSliders()
  }, [])

  const handleAdd = () => {
    setEditingSlider(null)
    setShowModal(true)
  }

  const handleEdit = (slider: Slider) => {
    setEditingSlider(slider)
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Delete Slider?',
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
      await sliderApi.deleteSlider(id)
      await fetchSliders()
      toast.success('Slider deleted successfully')
    } catch (error) {
      console.error('Error deleting slider:', error)
      toast.error('Failed to delete slider')
    } finally {
      setDeletingId(null)
    }
  }

  const handleToggleActive = async (slider: Slider) => {
    try {
      await sliderApi.updateSlider(slider.id, { is_active: !slider.is_active })
      await fetchSliders()
    } catch (error) {
      console.error('Error toggling slider:', error)
    }
  }

  const handleSave = () => {
    setShowModal(false)
    setEditingSlider(null)
    fetchSliders()
  }

  const handleCancel = () => {
    setShowModal(false)
    setEditingSlider(null)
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
          <h1 className="text-2xl font-bold text-foreground">Slider Management</h1>
          <p className="text-muted-foreground mt-1">Manage hero sliders displayed on the landing page</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Slider
        </button>
      </div>

      {sliders.length === 0 ? (
        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No sliders yet</h3>
          <p className="text-muted-foreground mb-4">Add your first slider to display on the landing page</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Slider
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="grid gap-4 p-4">
            {sliders.map((slider) => (
              <div
                key={slider.id}
                className={`flex items-center gap-4 p-4 border rounded-lg ${
                  slider.is_active ? 'border-border' : 'border-muted bg-muted/30'
                }`}
              >
                <div className="cursor-grab text-muted-foreground">
                  <GripVertical className="w-5 h-5" />
                </div>

                <div className="w-32 h-20 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  {slider.image ? (
                    <img
                      src={slider.image}
                      alt={slider.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-foreground truncate">{slider.title}</h3>
                  {slider.subtitle && (
                    <p className="text-sm text-muted-foreground truncate">{slider.subtitle}</p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      slider.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {slider.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Order: {slider.display_order}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(slider)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={slider.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {slider.is_active ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(slider)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(slider.id)}
                    disabled={deletingId === slider.id}
                    className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                    title="Delete"
                  >
                    {deletingId === slider.id ? (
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
        <SliderFormModal
          slider={editingSlider}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
