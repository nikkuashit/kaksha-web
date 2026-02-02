/**
 * Navigation Menu Store
 *
 * Zustand store that integrates with React Query for navigation menu state management
 */

import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { NavigationMenuItem } from '../services/api/navigationMenuService'

interface NavigationStore {
  // State
  menus: NavigationMenuItem[]
  selectedSchoolId: string | null
  isLoading: boolean
  error: string | null

  // Actions
  setMenus: (menus: NavigationMenuItem[]) => void
  setSelectedSchoolId: (schoolId: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  // Menu operations
  addMenu: (menu: NavigationMenuItem) => void
  updateMenu: (id: string, updates: Partial<NavigationMenuItem>) => void
  removeMenu: (id: string) => void
  reorderMenus: (items: Array<{ id: string; display_order: number }>) => void

  // Utility
  getMenuById: (id: string) => NavigationMenuItem | undefined
  getTopLevelMenus: () => NavigationMenuItem[]
  getActiveMenus: () => NavigationMenuItem[]
  clearMenus: () => void
}

export const useNavigationStore = create<NavigationStore>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        menus: [],
        selectedSchoolId: null,
        isLoading: false,
        error: null,

        // Actions
        setMenus: (menus) => set({ menus, error: null }),

        setSelectedSchoolId: (schoolId) => set({ selectedSchoolId: schoolId }),

        setLoading: (loading) => set({ isLoading: loading }),

        setError: (error) => set({ error }),

        // Menu operations
        addMenu: (menu) =>
          set((state) => ({
            menus: [...state.menus, menu]
          })),

        updateMenu: (id, updates) =>
          set((state) => ({
            menus: state.menus.map((menu) => {
              if (menu.id === id) {
                return { ...menu, ...updates }
              }
              // Update in children if exists
              if (menu.children) {
                return {
                  ...menu,
                  children: menu.children.map((child) =>
                    child.id === id ? { ...child, ...updates } : child
                  )
                }
              }
              return menu
            })
          })),

        removeMenu: (id) =>
          set((state) => ({
            menus: state.menus.filter((menu) => {
              // Remove from top level
              if (menu.id === id) return false

              // Remove from children
              if (menu.children) {
                menu.children = menu.children.filter((child) => child.id !== id)
              }
              return true
            })
          })),

        reorderMenus: (items) =>
          set((state) => {
            const updatedMenus = [...state.menus]

            items.forEach(({ id, display_order }) => {
              const menuIndex = updatedMenus.findIndex((m) => m.id === id)
              if (menuIndex !== -1) {
                const existingMenu = updatedMenus[menuIndex]
                if (existingMenu) {
                  updatedMenus[menuIndex] = {
                    ...existingMenu,
                    display_order
                  }
                }
              }
            })

            // Re-sort by display_order
            updatedMenus.sort((a, b) => a.display_order - b.display_order)

            return { menus: updatedMenus }
          }),

        // Utility functions
        getMenuById: (id) => {
          const menus = get().menus

          // Check top level
          const topLevel = menus.find((m) => m.id === id)
          if (topLevel) return topLevel

          // Check children
          for (const menu of menus) {
            if (menu.children) {
              const child = menu.children.find((c) => c.id === id)
              if (child) return child
            }
          }

          return undefined
        },

        getTopLevelMenus: () => {
          return get().menus.filter((menu) => !menu.parent)
        },

        getActiveMenus: () => {
          return get().menus.filter((menu) => menu.is_active)
        },

        clearMenus: () => set({ menus: [], error: null })
      }),
      {
        name: 'navigation-storage',
        partialize: (state) => ({
          // Only persist selected school ID
          selectedSchoolId: state.selectedSchoolId
        })
      }
    ),
    { name: 'NavigationStore' }
  )
)
