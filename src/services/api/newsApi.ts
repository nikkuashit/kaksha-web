import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface News {
  id: string
  title: string
  slug: string
  summary: string
  content: string
  featured_image: string | null
  author: string | null
  author_name: string | null
  published_date: string
  is_published: boolean
  is_featured: boolean
  views_count: number
  meta_title: string
  meta_description: string
  created_at: string
  updated_at: string
}

export interface NewsCreateInput {
  title: string
  slug: string
  summary: string
  content: string
  featured_image?: File
  published_date: string
  is_published?: boolean
  is_featured?: boolean
  meta_title?: string
  meta_description?: string
}

export interface NewsUpdateInput {
  title?: string
  slug?: string
  summary?: string
  content?: string
  featured_image?: File | null
  published_date?: string
  is_published?: boolean
  is_featured?: boolean
  meta_title?: string
  meta_description?: string
}

class NewsApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getNewsList(limit?: number): Promise<News[]> {
    const response = await axios.get(`${API_BASE_URL}/communications/news/`)
    const data = response.data.results || response.data
    return limit ? data.slice(0, limit) : data
  }

  async getNews(slug: string): Promise<News> {
    const response = await axios.get(`${API_BASE_URL}/communications/news/${slug}/`)
    return response.data
  }

  async getNewsById(id: string): Promise<News> {
    const response = await axios.get(`${API_BASE_URL}/communications/news/${id}/`)
    return response.data
  }

  async createNews(data: NewsCreateInput): Promise<News> {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('slug', data.slug)
    formData.append('summary', data.summary)
    formData.append('content', data.content)
    formData.append('published_date', data.published_date)

    if (data.featured_image) {formData.append('featured_image', data.featured_image)}
    if (data.is_published !== undefined) {formData.append('is_published', String(data.is_published))}
    if (data.is_featured !== undefined) {formData.append('is_featured', String(data.is_featured))}
    if (data.meta_title) {formData.append('meta_title', data.meta_title)}
    if (data.meta_description) {formData.append('meta_description', data.meta_description)}

    const response = await axios.post(`${API_BASE_URL}/communications/news/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updateNews(slug: string, data: NewsUpdateInput): Promise<News> {
    const hasFile = data.featured_image instanceof File

    if (hasFile) {
      const formData = new FormData()
      if (data.title) {formData.append('title', data.title)}
      if (data.slug) {formData.append('slug', data.slug)}
      if (data.summary) {formData.append('summary', data.summary)}
      if (data.content) {formData.append('content', data.content)}
      if (data.published_date) {formData.append('published_date', data.published_date)}
      if (data.featured_image) {formData.append('featured_image', data.featured_image)}
      if (data.is_published !== undefined) {formData.append('is_published', String(data.is_published))}
      if (data.is_featured !== undefined) {formData.append('is_featured', String(data.is_featured))}
      if (data.meta_title !== undefined) {formData.append('meta_title', data.meta_title)}
      if (data.meta_description !== undefined) {formData.append('meta_description', data.meta_description)}

      const response = await axios.patch(`${API_BASE_URL}/communications/news/${slug}/`, formData, {
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'multipart/form-data'
        }
      })
      return response.data
    }

    // For non-file updates, use JSON
    const updateData: Record<string, unknown> = {}
    if (data.title !== undefined) {updateData.title = data.title}
    if (data.slug !== undefined) {updateData.slug = data.slug}
    if (data.summary !== undefined) {updateData.summary = data.summary}
    if (data.content !== undefined) {updateData.content = data.content}
    if (data.published_date !== undefined) {updateData.published_date = data.published_date}
    if (data.is_published !== undefined) {updateData.is_published = data.is_published}
    if (data.is_featured !== undefined) {updateData.is_featured = data.is_featured}
    if (data.meta_title !== undefined) {updateData.meta_title = data.meta_title}
    if (data.meta_description !== undefined) {updateData.meta_description = data.meta_description}
    if (data.featured_image === null) {updateData.featured_image = null}

    const response = await axios.patch(`${API_BASE_URL}/communications/news/${slug}/`, updateData, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async deleteNews(slug: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/communications/news/${slug}/`, {
      headers: this.getAuthHeaders()
    })
  }
}

export const newsApi = new NewsApiService()
