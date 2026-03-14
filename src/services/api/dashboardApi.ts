import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface DashboardStats {
  pages: number
  galleries: number
  menuItems: number
  documents: number
}

class DashboardApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getStats(): Promise<DashboardStats> {
    // Fetch counts from all endpoints in parallel
    const [pagesRes, galleriesRes, menusRes, documentsRes] = await Promise.all([
      axios.get(`${API_BASE_URL}/cms/pages/`, {
        headers: this.getAuthHeaders()
      }),
      axios.get(`${API_BASE_URL}/cms/galleries/`, {
        headers: this.getAuthHeaders()
      }),
      axios.get(`${API_BASE_URL}/cms/navigation-menus/`, {
        headers: this.getAuthHeaders()
      }),
      axios.get(`${API_BASE_URL}/cms/documents/`, {
        headers: this.getAuthHeaders()
      })
    ])

    // Handle both paginated (count field) and non-paginated (array) responses
    const getCount = (data: unknown): number => {
      if (Array.isArray(data)) {
        return data.length
      }
      if (data && typeof data === 'object' && 'count' in data) {
        return (data as { count: number }).count
      }
      return 0
    }

    return {
      pages: getCount(pagesRes.data),
      galleries: getCount(galleriesRes.data),
      menuItems: getCount(menusRes.data),
      documents: getCount(documentsRes.data)
    }
  }
}

export const dashboardApi = new DashboardApiService()
