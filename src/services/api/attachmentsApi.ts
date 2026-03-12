import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface PageAttachment {
  id: string
  title: string
  description: string
  file: string // URL to the file
  file_size: number
  file_type: string
  category: 'policy' | 'form' | 'syllabus' | 'report' | 'other'
  is_public: boolean
  download_count: number
  created_at: string
  updated_at: string
}

export interface AttachmentCreateInput {
  title: string
  description?: string
  file: File
  category?: string
  is_public?: boolean
  page_slug?: string // To associate with a page
}

export interface AttachmentUpdateInput {
  title?: string
  description?: string
  category?: string
  is_public?: boolean
}

class AttachmentsApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getAttachments(pageSlug?: string): Promise<PageAttachment[]> {
    const params = pageSlug ? { page_slug: pageSlug } : {}
    // Don't send auth headers for public GET requests - they cause 401 errors with expired tokens
    const response = await axios.get(`${API_BASE_URL}/cms/documents/`, {
      params
    })
    return response.data.results || response.data
  }

  async getAttachment(id: string): Promise<PageAttachment> {
    const response = await axios.get(`${API_BASE_URL}/cms/documents/${id}/`, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async createAttachment(data: AttachmentCreateInput): Promise<PageAttachment> {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('file', data.file)

    if (data.description) {
      formData.append('description', data.description)
    }
    if (data.category) {
      formData.append('category', data.category)
    }
    if (data.is_public !== undefined) {
      formData.append('is_public', String(data.is_public))
    }
    if (data.page_slug) {
      formData.append('page_slug', data.page_slug)
    }

    // File size and type are calculated server-side
    formData.append('file_size', String(data.file.size))
    formData.append('file_type', data.file.type || 'application/octet-stream')

    const response = await axios.post(`${API_BASE_URL}/cms/documents/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updateAttachment(id: string, data: AttachmentUpdateInput): Promise<PageAttachment> {
    const response = await axios.patch(`${API_BASE_URL}/cms/documents/${id}/`, data, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async deleteAttachment(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/cms/documents/${id}/`, {
      headers: this.getAuthHeaders()
    })
  }

  async uploadMultiple(
    files: Array<{ file: File; title: string; description: string }>,
    pageSlug?: string
  ): Promise<PageAttachment[]> {
    const results: PageAttachment[] = []

    for (const fileData of files) {
      const attachment = await this.createAttachment({
        title: fileData.title,
        description: fileData.description,
        file: fileData.file,
        is_public: true,
        page_slug: pageSlug
      })
      results.push(attachment)
    }

    return results
  }
}

export const attachmentsApi = new AttachmentsApiService()
