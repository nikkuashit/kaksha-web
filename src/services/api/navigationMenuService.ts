/**
 * Navigation Menu API Service
 *
 * Handles all API calls related to navigation menu management
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface NavigationMenuItem {
  id: string
  parent: string | null
  title: string
  slug: string
  href: string
  icon?: string
  description?: string
  menu_type: 'page' | 'section' | 'dropdown' | 'external'
  is_external: boolean
  external_url?: string
  open_in_new_tab: boolean
  show_in_navigation: boolean
  show_in_footer: boolean
  show_in_landing_page: boolean
  display_order: number
  is_active: boolean
  created_at: string
  updated_at: string
  children?: NavigationMenuItem[]
}

export interface NavigationMenuListResponse {
  count: number
  next: string | null
  previous: string | null
  results: NavigationMenuItem[]
}

export interface CreateMenuPayload {
  parent?: string | null
  title: string
  slug: string
  href?: string
  icon?: string
  description?: string
  menu_type: 'page' | 'section' | 'dropdown' | 'external'
  is_external: boolean
  external_url?: string
  open_in_new_tab?: boolean
  show_in_navigation?: boolean
  show_in_footer?: boolean
  show_in_landing_page?: boolean
  display_order?: number
}

export interface UpdateMenuPayload extends Partial<CreateMenuPayload> {}

export const navigationMenuService = {
  /**
   * Get all navigation menus (public access)
   */
  async getMenus(filters?: {
    parent?: string | 'null'
    menu_type?: string
    is_active?: boolean
    show_in_navigation?: boolean
    show_in_footer?: boolean
    search?: string
    ordering?: string
  }): Promise<NavigationMenuListResponse> {
    const params = new URLSearchParams()

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.set(key, String(value))
        }
      })
    }

    const response = await axios.get(
      `${API_BASE_URL}/cms/navigation-menus/?${params.toString()}`
    )

    // Handle both paginated and non-paginated responses
    const data = response.data
    if (Array.isArray(data)) {
      return {
        count: data.length,
        next: null,
        previous: null,
        results: data,
      }
    }
    return data
  },

  /**
   * Get menu tree (hierarchical structure, top-level only)
   * This automatically includes nested children via the serializer
   */
  async getMenuTree(): Promise<NavigationMenuItem[]> {
    const params = new URLSearchParams({
      parent: 'null', // Top-level menus only
      show_in_navigation: 'true',
      ordering: 'display_order'
    })

    const response = await axios.get(
      `${API_BASE_URL}/cms/navigation-menus/?${params.toString()}`
    )

    // Handle both paginated and non-paginated responses
    const data = response.data
    if (Array.isArray(data)) {
      return data
    }
    return data.results
  },

  /**
   * Get all menus for admin (includes inactive)
   */
  async getAdminMenus(token?: string): Promise<NavigationMenuItem[]> {
    const params = new URLSearchParams({
      parent: 'null',
      ordering: 'display_order'
    })

    const config = token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : {}

    const response = await axios.get(
      `${API_BASE_URL}/cms/navigation-menus/?${params.toString()}`,
      config
    )

    // Handle both paginated and non-paginated responses
    const data = response.data
    if (Array.isArray(data)) {
      return data
    }
    return data.results
  },

  /**
   * Get single menu item by ID
   */
  async getMenu(id: string): Promise<NavigationMenuItem> {
    const response = await axios.get<NavigationMenuItem>(
      `${API_BASE_URL}/cms/navigation-menus/${id}/`
    )
    return response.data
  },

  /**
   * Create new menu item (admin only)
   */
  async createMenu(data: CreateMenuPayload, token: string): Promise<NavigationMenuItem> {
    const response = await axios.post<NavigationMenuItem>(
      `${API_BASE_URL}/cms/navigation-menus/`,
      data,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    return response.data
  },

  /**
   * Update menu item (admin only)
   */
  async updateMenu(
    id: string,
    data: UpdateMenuPayload,
    token: string
  ): Promise<NavigationMenuItem> {
    const response = await axios.patch<NavigationMenuItem>(
      `${API_BASE_URL}/cms/navigation-menus/${id}/`,
      data,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    return response.data
  },

  /**
   * Delete menu item (admin only)
   */
  async deleteMenu(id: string, token: string): Promise<void> {
    await axios.delete(
      `${API_BASE_URL}/cms/navigation-menus/${id}/`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
  },

  /**
   * Reorder menu items (admin only)
   * Updates display_order for multiple items
   */
  async reorderMenus(
    items: Array<{ id: string; display_order: number }>,
    token: string
  ): Promise<void> {
    const promises = items.map(item =>
      axios.patch(
        `${API_BASE_URL}/cms/navigation-menus/${item.id}/`,
        { display_order: item.display_order },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
    )
    await Promise.all(promises)
  },

  /**
   * Toggle menu active state (admin only)
   */
  async toggleActive(id: string, isActive: boolean, token: string): Promise<NavigationMenuItem> {
    const response = await axios.patch<NavigationMenuItem>(
      `${API_BASE_URL}/cms/navigation-menus/${id}/`,
      { is_active: isActive },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    return response.data
  }
}
