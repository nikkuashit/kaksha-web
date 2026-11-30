import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export interface DashboardStats {
  students: number
  grades: number
  sections: number
}

class DashboardApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getStats(): Promise<DashboardStats> {
    // Fetch counts from core ERP endpoints in parallel
    const [studentsRes, gradesRes, sectionsRes] = await Promise.all([
      axios.get(`${API_BASE_URL}/academics/students/`, {
        headers: this.getAuthHeaders(),
        params: { status: 'active', page_size: 1 },
      }),
      axios.get(`${API_BASE_URL}/academics/grades/`, {
        headers: this.getAuthHeaders(),
      }),
      axios.get(`${API_BASE_URL}/academics/sections/`, {
        headers: this.getAuthHeaders(),
      }),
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
      students: getCount(studentsRes.data),
      grades: getCount(gradesRes.data),
      sections: getCount(sectionsRes.data),
    }
  }
}

export const dashboardApi = new DashboardApiService()
