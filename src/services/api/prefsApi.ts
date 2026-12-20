/** A person's own conveniences: pinned menu items and saved list views (kaksha-api, /accounts/favorites/ and /saved-views/). */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function headers(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export type SavedViewScreen = 'students' | 'employees'

export interface SavedViewRow {
  id: string
  screen: SavedViewScreen
  name: string
  params: Record<string, string>
}

export const prefsApi = {
  async favorites(): Promise<string[]> {
    const { data } = await axios.get<{ items: string[] }>(`${API_BASE_URL}/accounts/favorites/`, { headers: headers() })
    return data.items
  },
  async saveFavorites(items: string[]): Promise<string[]> {
    const { data } = await axios.put<{ items: string[] }>(`${API_BASE_URL}/accounts/favorites/`, { items }, { headers: headers() })
    return data.items
  },
  async savedViews(screen: SavedViewScreen): Promise<SavedViewRow[]> {
    const { data } = await axios.get<{ results: SavedViewRow[] }>(`${API_BASE_URL}/accounts/saved-views/`, { headers: headers(), params: { screen } })
    return data.results
  },
  async createSavedView(screen: SavedViewScreen, name: string, params: Record<string, string>): Promise<SavedViewRow> {
    const { data } = await axios.post<SavedViewRow>(`${API_BASE_URL}/accounts/saved-views/`, { screen, name, params }, { headers: headers() })
    return data
  },
  async renameSavedView(id: string, name: string): Promise<SavedViewRow> {
    const { data } = await axios.patch<SavedViewRow>(`${API_BASE_URL}/accounts/saved-views/${id}/`, { name }, { headers: headers() })
    return data
  },
  async deleteSavedView(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/accounts/saved-views/${id}/`, { headers: headers() })
  },
}
