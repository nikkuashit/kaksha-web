import { useState, useEffect } from 'react'
import {
  Plus,
  Edit2,
  Trash2,
  Loader2,
  X,
  Save,
  Newspaper,
  Eye,
  EyeOff,
  Star,
  Calendar
} from 'lucide-react'
import { toast } from 'sonner'
import Swal from 'sweetalert2'
import { newsApi, News, NewsCreateInput, NewsUpdateInput } from '../../services/api/newsApi'
import { CoverImageUpload } from './CoverImageUpload'

interface NewsFormModalProps {
  news: News | null
  onSave: () => void
  onCancel: () => void
}

function NewsFormModal({ news, onSave, onCancel }: NewsFormModalProps) {
  const [saving, setSaving] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(news?.featured_image || null)

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  const [formData, setFormData] = useState({
    title: news?.title || '',
    slug: news?.slug || '',
    summary: news?.summary || '',
    content: news?.content || '',
    published_date: news?.published_date
      ? new Date(news.published_date).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
    is_published: news?.is_published ?? false,
    is_featured: news?.is_featured ?? false,
    meta_title: news?.meta_title || '',
    meta_description: news?.meta_description || ''
  })

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    setFormData(prev => ({
      ...prev,
      title,
      slug: news ? prev.slug : generateSlug(title)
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
      if (news) {
        const updateData: NewsUpdateInput = {
          title: formData.title,
          slug: formData.slug,
          summary: formData.summary,
          content: formData.content,
          published_date: formData.published_date,
          is_published: formData.is_published,
          is_featured: formData.is_featured,
          meta_title: formData.meta_title,
          meta_description: formData.meta_description
        }
        if (imageFile) {
          updateData.featured_image = imageFile
        } else if (!imagePreview && news.featured_image) {
          updateData.featured_image = null
        }
        await newsApi.updateNews(news.slug, updateData)
        toast.success('News updated successfully')
      } else {
        const createData: NewsCreateInput = {
          title: formData.title,
          slug: formData.slug,
          summary: formData.summary,
          content: formData.content,
          published_date: formData.published_date,
          is_published: formData.is_published,
          is_featured: formData.is_featured,
          meta_title: formData.meta_title,
          meta_description: formData.meta_description
        }
        if (imageFile) {
          createData.featured_image = imageFile
        }
        await newsApi.createNews(createData)
        toast.success('News created successfully')
      }
      onSave()
    } catch (error) {
      console.error('Error saving news:', error)
      toast.error('Failed to save news. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-bold text-foreground">
            {news ? 'Edit News' : 'Add New News'}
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
                  placeholder="News title"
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
                  placeholder="news-slug"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Summary *</label>
              <textarea
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                rows={2}
                required
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Brief summary of the news..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Content *</label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={6}
                required
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Full news content..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Published Date</label>
              <input
                type="datetime-local"
                value={formData.published_date}
                onChange={(e) => setFormData({ ...formData, published_date: e.target.value })}
                disabled={saving}
                className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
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

            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-medium text-foreground mb-4">SEO Settings</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Meta Title</label>
                  <input
                    type="text"
                    value={formData.meta_title}
                    onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
                    disabled={saving}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="SEO title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Meta Description</label>
                  <textarea
                    value={formData.meta_description}
                    onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                    rows={2}
                    disabled={saving}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="SEO description"
                  />
                </div>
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

export function NewsManagement() {
  const [newsList, setNewsList] = useState<News[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingNews, setEditingNews] = useState<News | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchNews = async () => {
    try {
      setLoading(true)
      const data = await newsApi.getNewsList()
      setNewsList(data)
    } catch (error) {
      console.error('Error fetching news:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNews()
  }, [])

  const handleAdd = () => {
    setEditingNews(null)
    setShowModal(true)
  }

  const handleEdit = (news: News) => {
    setEditingNews(news)
    setShowModal(true)
  }

  const handleDelete = async (slug: string) => {
    const result = await Swal.fire({
      title: 'Delete News?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    })

    if (!result.isConfirmed) {return}

    setDeletingId(slug)
    try {
      await newsApi.deleteNews(slug)
      await fetchNews()
      toast.success('News deleted successfully')
    } catch (error) {
      console.error('Error deleting news:', error)
      toast.error('Failed to delete news')
    } finally {
      setDeletingId(null)
    }
  }

  const handleTogglePublished = async (news: News) => {
    try {
      await newsApi.updateNews(news.slug, { is_published: !news.is_published })
      await fetchNews()
    } catch (error) {
      console.error('Error toggling news:', error)
    }
  }

  const handleToggleFeatured = async (news: News) => {
    try {
      await newsApi.updateNews(news.slug, { is_featured: !news.is_featured })
      await fetchNews()
    } catch (error) {
      console.error('Error toggling featured:', error)
    }
  }

  const handleSave = () => {
    setShowModal(false)
    setEditingNews(null)
    fetchNews()
  }

  const handleCancel = () => {
    setShowModal(false)
    setEditingNews(null)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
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
          <h1 className="text-2xl font-bold text-foreground">News Management</h1>
          <p className="text-muted-foreground mt-1">Manage news articles and announcements</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add News
        </button>
      </div>

      {newsList.length === 0 ? (
        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <Newspaper className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No news articles yet</h3>
          <p className="text-muted-foreground mb-4">Add your first news article</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add News
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="grid gap-4 p-4">
            {newsList.map((news) => (
              <div
                key={news.id}
                className={`flex items-center gap-4 p-4 border rounded-lg ${
                  news.is_published ? 'border-border' : 'border-muted bg-muted/30'
                }`}
              >
                <div className="w-24 h-16 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                  {news.featured_image ? (
                    <img
                      src={news.featured_image}
                      alt={news.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Newspaper className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-foreground truncate">{news.title}</h3>
                  <p className="text-sm text-muted-foreground truncate">{news.summary}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      {formatDate(news.published_date)}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      news.is_published
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {news.is_published ? 'Published' : 'Draft'}
                    </span>
                    {news.is_featured && (
                      <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                        Featured
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {news.views_count} views
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleFeatured(news)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={news.is_featured ? 'Remove from featured' : 'Mark as featured'}
                  >
                    <Star className={`w-4 h-4 ${news.is_featured ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`} />
                  </button>
                  <button
                    onClick={() => handleTogglePublished(news)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title={news.is_published ? 'Unpublish' : 'Publish'}
                  >
                    {news.is_published ? (
                      <Eye className="w-4 h-4 text-green-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(news)}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(news.slug)}
                    disabled={deletingId === news.slug}
                    className="p-2 hover:bg-destructive/10 rounded-lg transition-colors"
                    title="Delete"
                  >
                    {deletingId === news.slug ? (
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
        <NewsFormModal
          news={editingNews}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  )
}
