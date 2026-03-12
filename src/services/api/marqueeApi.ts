import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface Marquee {
  id: string
  text: string
  link: string
  display_order: number
  is_active: boolean
  start_date: string | null
  end_date: string | null
  created_at: string
  updated_at: string
  is_new: boolean
}

export interface MarqueeCreateInput {
  text: string
  link?: string
  display_order?: number
  is_active?: boolean
  start_date?: string
  end_date?: string
}

export interface MarqueeUpdateInput {
  text?: string
  link?: string
  display_order?: number
  is_active?: boolean
  start_date?: string | null
  end_date?: string | null
}

class MarqueeApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getMarquees(): Promise<Marquee[]> {
    const response = await axios.get(`${API_BASE_URL}/cms/marquees/`)
    return response.data.results || response.data
  }

  async getMarquee(id: string): Promise<Marquee> {
    const response = await axios.get(`${API_BASE_URL}/cms/marquees/${id}/`)
    return response.data
  }

  async createMarquee(data: MarqueeCreateInput): Promise<Marquee> {
    const response = await axios.post(`${API_BASE_URL}/cms/marquees/`, data, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async updateMarquee(id: string, data: MarqueeUpdateInput): Promise<Marquee> {
    const response = await axios.patch(`${API_BASE_URL}/cms/marquees/${id}/`, data, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async deleteMarquee(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/cms/marquees/${id}/`, {
      headers: this.getAuthHeaders()
    })
  }

  async reorderMarquees(marquees: { id: string; display_order: number }[]): Promise<void> {
    const promises = marquees.map(m =>
      axios.patch(
        `${API_BASE_URL}/cms/marquees/${m.id}/`,
        { display_order: m.display_order },
        { headers: this.getAuthHeaders() }
      )
    )
    await Promise.all(promises)
  }
}

export const marqueeApi = new MarqueeApiService()
