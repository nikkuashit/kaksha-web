import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export type EventType = 'academic' | 'sports' | 'cultural' | 'holiday' | 'other'

export interface Event {
  id: string
  title: string
  slug: string
  description: string
  event_type: EventType
  start_date: string
  end_date: string
  location: string
  featured_image: string | null
  organizer: string | null
  organizer_name: string | null
  is_published: boolean
  is_featured: boolean
  max_participants: number | null
  registration_required: boolean
  created_at: string
  updated_at: string
  is_new: boolean
  is_upcoming: boolean
}

export interface EventCreateInput {
  title: string
  slug?: string
  description: string
  event_type?: EventType
  start_date: string
  end_date: string
  location?: string
  featured_image?: File | null
  is_published?: boolean
  is_featured?: boolean
  max_participants?: number | null
  registration_required?: boolean
}

export interface EventUpdateInput {
  title?: string
  slug?: string
  description?: string
  event_type?: EventType
  start_date?: string
  end_date?: string
  location?: string
  featured_image?: File | null
  is_published?: boolean
  is_featured?: boolean
  max_participants?: number | null
  registration_required?: boolean
}

class EventApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getEvents(): Promise<Event[]> {
    const response = await axios.get(`${API_BASE_URL}/communications/events/`, {
      headers: this.getAuthHeaders()
    })
    return response.data.results || response.data
  }

  async getPublishedEvents(): Promise<Event[]> {
    const response = await axios.get(`${API_BASE_URL}/communications/events/?is_published=true`)
    return response.data.results || response.data
  }

  async getUpcomingEvents(): Promise<Event[]> {
    const response = await axios.get(`${API_BASE_URL}/communications/events/?is_published=true&ordering=start_date`)
    const events = response.data.results || response.data
    // Filter to only upcoming events
    const now = new Date()
    return events.filter((event: Event) => new Date(event.start_date) > now)
  }

  async getFeaturedEvents(): Promise<Event[]> {
    const response = await axios.get(`${API_BASE_URL}/communications/events/?is_published=true&is_featured=true`)
    return response.data.results || response.data
  }

  async getEvent(slug: string): Promise<Event> {
    const response = await axios.get(`${API_BASE_URL}/communications/events/${slug}/`)
    return response.data
  }

  async createEvent(data: EventCreateInput): Promise<Event> {
    const formData = new FormData()

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'featured_image' && value instanceof File) {
          formData.append(key, value)
        } else {
          formData.append(key, String(value))
        }
      }
    })

    const response = await axios.post(`${API_BASE_URL}/communications/events/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updateEvent(slug: string, data: EventUpdateInput): Promise<Event> {
    const formData = new FormData()

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        if (key === 'featured_image' && value instanceof File) {
          formData.append(key, value)
        } else if (value !== null) {
          formData.append(key, String(value))
        }
      }
    })

    const response = await axios.patch(`${API_BASE_URL}/communications/events/${slug}/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async deleteEvent(slug: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/communications/events/${slug}/`, {
      headers: this.getAuthHeaders()
    })
  }

  async togglePublished(event: Event): Promise<Event> {
    const response = await axios.patch(
      `${API_BASE_URL}/communications/events/${event.slug}/`,
      { is_published: !event.is_published },
      { headers: this.getAuthHeaders() }
    )
    return response.data
  }

  async toggleFeatured(event: Event): Promise<Event> {
    const response = await axios.patch(
      `${API_BASE_URL}/communications/events/${event.slug}/`,
      { is_featured: !event.is_featured },
      { headers: this.getAuthHeaders() }
    )
    return response.data
  }
}

export const eventApi = new EventApiService()
