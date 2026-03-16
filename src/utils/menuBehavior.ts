/**
 * Menu Behavior Utilities
 *
 * Handles intelligent menu behavior based on:
 * - Single child: Navigate directly to child
 * - Multiple children: Show dropdown
 * - External link: Redirect to external URL
 * - Direct page: Navigate to page
 */

export interface MenuItem {
  id: string
  title: string
  slug: string
  href: string
  type: 'page' | 'section' | 'dropdown' | 'external'
  isExternal?: boolean
  externalUrl?: string
  openInNewTab?: boolean
  submenu?: MenuItem[]
  showInNavigation?: boolean
  order?: number
}

export type MenuBehaviorType = 'external' | 'direct' | 'single-child' | 'dropdown'

export interface MenuBehavior {
  type: MenuBehaviorType
  targetHref?: string
  targetUrl?: string
  openInNewTab?: boolean
  showDropdown?: boolean
}

/**
 * Determines the behavior of a menu item based on its properties
 */
export function getMenuBehavior(menu: MenuItem): MenuBehavior {
  // External link - always redirect
  if (menu.isExternal && menu.externalUrl) {
    return {
      type: 'external',
      targetUrl: menu.externalUrl,
      openInNewTab: menu.openInNewTab ?? true
    }
  }

  // No children - direct navigation
  if (!menu.submenu || menu.submenu.length === 0) {
    return {
      type: 'direct',
      targetHref: menu.href
    }
  }

  // Single child - navigate to child directly (smart redirect)
  if (menu.submenu.length === 1) {
    const child = menu.submenu[0]
    if (child) {
      return {
        type: 'single-child',
        targetHref: child.href
      }
    }
  }

  // Multiple children - show dropdown
  return {
    type: 'dropdown',
    showDropdown: true
  }
}

/**
 * Gets the display type for a menu item (for admin UI)
 */
export function getMenuDisplayType(menu: MenuItem): string {
  if (menu.isExternal) {return 'External Link'}

  if (!menu.submenu || menu.submenu.length === 0) {
    return 'Page'
  }

  if (menu.submenu.length === 1) {
    return 'Single Child (Direct Link)'
  }

  return `Dropdown (${menu.submenu.length} items)`
}

/**
 * Checks if a menu item should show a dropdown indicator
 */
export function shouldShowDropdownIndicator(menu: MenuItem): boolean {
  // Only show dropdown indicator if there are multiple children
  return !!(menu.submenu && menu.submenu.length > 1)
}

/**
 * Gets the navigation target for a menu item
 * Returns the href that should be used for navigation
 */
export function getNavigationTarget(menu: MenuItem): string | null {
  const behavior = getMenuBehavior(menu)

  switch (behavior.type) {
    case 'external':
      return behavior.targetUrl ?? null
    case 'single-child':
    case 'direct':
      return behavior.targetHref ?? null
    case 'dropdown':
      return null // No direct navigation for dropdowns
    default:
      return null
  }
}

/**
 * Validates menu structure
 */
export function validateMenuStructure(menu: MenuItem): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  // Check required fields
  if (!menu.title || menu.title.trim() === '') {
    errors.push('Title is required')
  }

  if (!menu.slug || menu.slug.trim() === '') {
    errors.push('Slug is required')
  }

  // Check href or external URL
  if (menu.isExternal) {
    if (!menu.externalUrl || menu.externalUrl.trim() === '') {
      errors.push('External URL is required for external links')
    }
  } else {
    if (!menu.href || menu.href.trim() === '') {
      errors.push('Internal path (href) is required for internal links')
    }
  }

  // Check submenu recursively
  if (menu.submenu && menu.submenu.length > 0) {
    menu.submenu.forEach((child, index) => {
      const childValidation = validateMenuStructure(child)
      if (!childValidation.isValid) {
        errors.push(
          `Child menu item "${child.title || index + 1}": ${childValidation.errors.join(', ')}`
        )
      }
    })
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Flattens nested menu structure into a flat array
 */
export function flattenMenuTree(menus: MenuItem[]): MenuItem[] {
  const result: MenuItem[] = []

  function traverse(menu: MenuItem) {
    result.push(menu)
    if (menu.submenu && menu.submenu.length > 0) {
      menu.submenu.forEach(traverse)
    }
  }

  menus.forEach(traverse)
  return result
}

/**
 * Builds hierarchical menu tree from flat array with parent references
 */
export function buildMenuTree(
  items: (MenuItem & { parent?: string | null })[]
): MenuItem[] {
  const itemMap = new Map<string, MenuItem>()
  const rootItems: MenuItem[] = []

  // First pass: create map of all items
  items.forEach(item => {
    itemMap.set(item.id, { ...item, submenu: [] })
  })

  // Second pass: build hierarchy
  items.forEach(item => {
    const node = itemMap.get(item.id)!

    if (item.parent) {
      const parent = itemMap.get(item.parent)
      if (parent) {
        if (!parent.submenu) {parent.submenu = []}
        parent.submenu.push(node)
      } else {
        rootItems.push(node)
      }
    } else {
      rootItems.push(node)
    }
  })

  // Sort by display order
  const sortByOrder = (a: MenuItem, b: MenuItem) => (a.order ?? 0) - (b.order ?? 0)
  rootItems.sort(sortByOrder)
  rootItems.forEach(item => {
    if (item.submenu) {item.submenu.sort(sortByOrder)}
  })

  return rootItems
}

/**
 * Counts total menu items including children
 */
export function countMenuItems(menus: MenuItem[]): number {
  let count = 0

  function traverse(menu: MenuItem) {
    count++
    if (menu.submenu && menu.submenu.length > 0) {
      menu.submenu.forEach(traverse)
    }
  }

  menus.forEach(traverse)
  return count
}

/**
 * Gets the maximum depth of menu hierarchy
 */
export function getMenuDepth(menus: MenuItem[]): number {
  function getDepth(menu: MenuItem, currentDepth: number): number {
    if (!menu.submenu || menu.submenu.length === 0) {
      return currentDepth
    }

    return Math.max(
      ...menu.submenu.map(child => getDepth(child, currentDepth + 1))
    )
  }

  if (menus.length === 0) {return 0}

  return Math.max(...menus.map(menu => getDepth(menu, 1)))
}
