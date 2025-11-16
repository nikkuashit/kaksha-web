/**
 * Navigation Menu Hooks
 *
 * React Query hooks that integrate with Zustand store for navigation menu operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { navigationMenuService, type CreateMenuPayload, type UpdateMenuPayload } from '../services/api/navigationMenuService'
import { useNavigationStore } from '../stores/useNavigationStore'

const QUERY_KEY = 'navigation-menus'

/**
 * Hook to fetch navigation menus (public access)
 * Automatically updates zustand store on success
 */
export function useNavigationMenus(schoolId?: string) {
  const { setMenus, setLoading, setError } = useNavigationStore()

  return useQuery({
    queryKey: [QUERY_KEY, 'tree', schoolId],
    queryFn: async () => {
      setLoading(true)
      try {
        const menus = await navigationMenuService.getMenuTree(schoolId)
        setMenus(menus)
        setError(null)
        return menus
      } catch (error: any) {
        const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch menus'
        setError(errorMsg)
        throw error
      } finally {
        setLoading(false)
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to fetch admin menus (includes inactive)
 * Will try with token if available, falls back to public access
 */
export function useAdminNavigationMenus(schoolId?: string, token?: string) {
  const { setMenus, setLoading, setError } = useNavigationStore()

  return useQuery({
    queryKey: [QUERY_KEY, 'admin', schoolId, token],
    queryFn: async () => {
      setLoading(true)
      try {
        // Try with token first, if available
        if (token && token !== 'mock-jwt-token') {
          const menus = await navigationMenuService.getAdminMenus(schoolId, token)
          setMenus(menus)
          setError(null)
          return menus
        }

        // Fallback to public access (only shows active menus)
        const menus = await navigationMenuService.getMenuTree(schoolId)
        setMenus(menus)
        setError(null)
        return menus
      } catch (error: any) {
        const errorMsg = error.response?.data?.detail || error.response?.data?.message || error.message || 'Failed to fetch admin menus'
        setError(errorMsg)
        throw error
      } finally {
        setLoading(false)
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes for admin data
  })
}

/**
 * Hook to create a new menu item
 */
export function useCreateMenu() {
  const queryClient = useQueryClient()
  const { addMenu, setError } = useNavigationStore()

  return useMutation({
    mutationFn: ({ data, token }: { data: CreateMenuPayload; token: string }) =>
      navigationMenuService.createMenu(data, token),
    onSuccess: (newMenu) => {
      // Update zustand store
      addMenu(newMenu)

      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })

      setError(null)
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create menu'
      setError(errorMsg)
    },
  })
}

/**
 * Hook to update a menu item
 */
export function useUpdateMenu() {
  const queryClient = useQueryClient()
  const { updateMenu, setError } = useNavigationStore()

  return useMutation({
    mutationFn: ({ id, data, token }: { id: string; data: UpdateMenuPayload; token: string }) =>
      navigationMenuService.updateMenu(id, data, token),
    onSuccess: (updatedMenu) => {
      // Update zustand store
      updateMenu(updatedMenu.id, updatedMenu)

      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })

      setError(null)
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update menu'
      setError(errorMsg)
    },
  })
}

/**
 * Hook to delete a menu item
 */
export function useDeleteMenu() {
  const queryClient = useQueryClient()
  const { removeMenu, setError } = useNavigationStore()

  return useMutation({
    mutationFn: ({ id, token }: { id: string; token: string }) =>
      navigationMenuService.deleteMenu(id, token),
    onSuccess: (_, variables) => {
      // Update zustand store
      removeMenu(variables.id)

      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })

      setError(null)
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to delete menu'
      setError(errorMsg)
    },
  })
}

/**
 * Hook to toggle menu active state
 */
export function useToggleMenuActive() {
  const queryClient = useQueryClient()
  const { updateMenu, setError } = useNavigationStore()

  return useMutation({
    mutationFn: ({ id, isActive, token }: { id: string; isActive: boolean; token: string }) =>
      navigationMenuService.toggleActive(id, isActive, token),
    onSuccess: (updatedMenu) => {
      // Update zustand store
      updateMenu(updatedMenu.id, { is_active: updatedMenu.is_active })

      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })

      setError(null)
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to toggle menu state'
      setError(errorMsg)
    },
  })
}

/**
 * Hook to reorder menus
 */
export function useReorderMenus() {
  const queryClient = useQueryClient()
  const { reorderMenus, setError } = useNavigationStore()

  return useMutation({
    mutationFn: ({ items, token }: { items: Array<{ id: string; display_order: number }>; token: string }) =>
      navigationMenuService.reorderMenus(items, token),
    onSuccess: (_, variables) => {
      // Update zustand store
      reorderMenus(variables.items)

      // Invalidate queries to refetch
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })

      setError(null)
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to reorder menus'
      setError(errorMsg)
    },
  })
}

/**
 * Hook to access zustand store selectors
 */
export function useNavigationSelectors() {
  return {
    menus: useNavigationStore((state) => state.menus),
    isLoading: useNavigationStore((state) => state.isLoading),
    error: useNavigationStore((state) => state.error),
    selectedSchoolId: useNavigationStore((state) => state.selectedSchoolId),
    getMenuById: useNavigationStore((state) => state.getMenuById),
    getTopLevelMenus: useNavigationStore((state) => state.getTopLevelMenus),
    getActiveMenus: useNavigationStore((state) => state.getActiveMenus),
  }
}
