import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface Slider {
  id: string
  title: string
  subtitle: string
  description: string
  image: string
  cta_text: string
  cta_link: string
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SliderCreateInput {
  title: string
  subtitle?: string
  description?: string
  image: File
  cta_text?: string
  cta_link?: string
  display_order?: number
  is_active?: boolean
}

export interface SliderUpdateInput {
  title?: string
  subtitle?: string
  description?: string
  image?: File
  cta_text?: string
  cta_link?: string
  display_order?: number
  is_active?: boolean
}

class SliderApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getSliders(): Promise<Slider[]> {
    const response = await axios.get(`${API_BASE_URL}/cms/sliders/`)
    return response.data.results || response.data
  }

  async getSlider(id: string): Promise<Slider> {
    const response = await axios.get(`${API_BASE_URL}/cms/sliders/${id}/`)
    return response.data
  }

  async createSlider(data: SliderCreateInput): Promise<Slider> {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('image', data.image)

    if (data.subtitle) {formData.append('subtitle', data.subtitle)}
    if (data.description) {formData.append('description', data.description)}
    if (data.cta_text) {formData.append('cta_text', data.cta_text)}
    if (data.cta_link) {formData.append('cta_link', data.cta_link)}
    if (data.display_order !== undefined) {formData.append('display_order', String(data.display_order))}
    if (data.is_active !== undefined) {formData.append('is_active', String(data.is_active))}

    const response = await axios.post(`${API_BASE_URL}/cms/sliders/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updateSlider(id: string, data: SliderUpdateInput): Promise<Slider> {
    const formData = new FormData()

    if (data.title) {formData.append('title', data.title)}
    if (data.subtitle !== undefined) {formData.append('subtitle', data.subtitle)}
    if (data.description !== undefined) {formData.append('description', data.description)}
    if (data.image) {formData.append('image', data.image)}
    if (data.cta_text !== undefined) {formData.append('cta_text', data.cta_text)}
    if (data.cta_link !== undefined) {formData.append('cta_link', data.cta_link)}
    if (data.display_order !== undefined) {formData.append('display_order', String(data.display_order))}
    if (data.is_active !== undefined) {formData.append('is_active', String(data.is_active))}

    const response = await axios.patch(`${API_BASE_URL}/cms/sliders/${id}/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async deleteSlider(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/cms/sliders/${id}/`, {
      headers: this.getAuthHeaders()
    })
  }

  async reorderSliders(sliders: { id: string; display_order: number }[]): Promise<void> {
    const promises = sliders.map(s =>
      axios.patch(
        `${API_BASE_URL}/cms/sliders/${s.id}/`,
        { display_order: s.display_order },
        { headers: this.getAuthHeaders() }
      )
    )
    await Promise.all(promises)
  }
}

export const sliderApi = new SliderApiService()
