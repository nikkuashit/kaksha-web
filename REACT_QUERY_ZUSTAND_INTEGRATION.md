# React Query + Zustand Integration Guide

## Architecture Overview

The navigation menu system uses a hybrid approach combining:
- **React Query**: Server state management, caching, and API operations
- **Zustand**: Client-side state management with persistence
- **Axios**: HTTP client for API calls

### Benefits of This Approach

1. **React Query** handles:
   - API data fetching and caching
   - Automatic refetching and revalidation
   - Loading and error states
   - Optimistic updates
   - Query invalidation

2. **Zustand** provides:
   - Global state access without prop drilling
   - Persistent storage (selected school ID)
   - Fast local state updates
   - Dev tools integration
   - Simple, minimal API

3. **Integration**:
   - React Query fetches data → Updates Zustand store
   - Mutations update both API and Zustand
   - Components can use either or both

## File Structure

```
src/
├── services/
│   └── api/
│       └── navigationMenuService.ts      # API service layer
├── stores/
│   └── useNavigationStore.ts             # Zustand store
├── hooks/
│   └── useNavigationMenus.ts             # React Query hooks
└── main.tsx                               # QueryClientProvider setup
```

## 1. API Service Layer

**File**: `src/services/api/navigationMenuService.ts`

Pure TypeScript functions for API calls:

```typescript
// Example usage
import { navigationMenuService } from '../services/api/navigationMenuService'

// Fetch menus
const menus = await navigationMenuService.getMenuTree(schoolId)

// Create menu (requires auth token)
const newMenu = await navigationMenuService.createMenu(data, token)

// Update menu
const updated = await navigationMenuService.updateMenu(id, data, token)

// Delete menu
await navigationMenuService.deleteMenu(id, token)
```

## 2. Zustand Store

**File**: `src/stores/useNavigationStore.ts`

Global state management with persistence:

```typescript
import { useNavigationStore } from '../stores/useNavigationStore'

function MyComponent() {
  // Access state
  const menus = useNavigationStore(state => state.menus)
  const isLoading = useNavigationStore(state => state.isLoading)
  const error = useNavigationStore(state => state.error)

  // Access actions
  const setMenus = useNavigationStore(state => state.setMenus)
  const updateMenu = useNavigationStore(state => state.updateMenu)

  // Access utility functions
  const getMenuById = useNavigationStore(state => state.getMenuById)
  const activeMenus = useNavigationStore(state => state.getActiveMenus())

  // ...
}
```

**Available State:**
- `menus`: Array of navigation menu items
- `selectedSchoolId`: Currently selected school
- `isLoading`: Loading state
- `error`: Error message

**Available Actions:**
- `setMenus(menus)`: Set all menus
- `addMenu(menu)`: Add new menu to store
- `updateMenu(id, updates)`: Update menu by ID
- `removeMenu(id)`: Remove menu by ID
- `reorderMenus(items)`: Reorder menus
- `setLoading(loading)`: Set loading state
- `setError(error)`: Set error message

**Available Utilities:**
- `getMenuById(id)`: Find menu by ID
- `getTopLevelMenus()`: Get only top-level menus
- `getActiveMenus()`: Get only active menus
- `clearMenus()`: Clear all menus

## 3. React Query Hooks

**File**: `src/hooks/useNavigationMenus.ts`

Hooks that combine React Query with Zustand:

### `useNavigationMenus(schoolId?)`

Fetch navigation menus (public access):

```typescript
import { useNavigationMenus } from '../hooks/useNavigationMenus'

function PublicHeader() {
  const { data: menus, isLoading, error } = useNavigationMenus(schoolId)

  if (isLoading) return <Skeleton />
  if (error) return <Error message={error.message} />

  return (
    <nav>
      {menus?.map(menu => (
        <MenuItem key={menu.id} item={menu} />
      ))}
    </nav>
  )
}
```

**Features:**
- Automatically updates Zustand store
- Caches data for 5 minutes
- Public access (no auth required)
- Only fetches active menus
- Returns hierarchical structure with children

### `useAdminNavigationMenus(schoolId?, token?)`

Fetch admin menus (includes inactive):

```typescript
import { useAdminNavigationMenus } from '../hooks/useNavigationMenus'

function AdminPanel() {
  const token = localStorage.getItem('token')
  const { data: menus, isLoading } = useAdminNavigationMenus(schoolId, token)

  // All menus including inactive
  return <MenuManager menus={menus} />
}
```

### `useCreateMenu()`

Create new menu item:

```typescript
import { useCreateMenu } from '../hooks/useNavigationMenus'

function AddMenuButton() {
  const createMenu = useCreateMenu()
  const token = localStorage.getItem('token')

  const handleCreate = async () => {
    const data = {
      organization: 'org-uuid',
      school: 'school-uuid',
      title: 'New Menu',
      slug: 'new-menu',
      href: '/new-menu',
      menu_type: 'page',
      is_external: false,
      show_in_navigation: true,
      display_order: 5
    }

    await createMenu.mutateAsync({ data, token })
  }

  return (
    <button
      onClick={handleCreate}
      disabled={createMenu.isPending}
    >
      {createMenu.isPending ? 'Creating...' : 'Add Menu'}
    </button>
  )
}
```

### `useUpdateMenu()`

Update existing menu:

```typescript
import { useUpdateMenu } from '../hooks/useNavigationMenus'

function EditMenuForm({ menuId }) {
  const updateMenu = useUpdateMenu()
  const token = localStorage.getItem('token')

  const handleSave = async (updates) => {
    await updateMenu.mutateAsync({
      id: menuId,
      data: updates,
      token
    })
  }

  return <Form onSubmit={handleSave} />
}
```

### `useDeleteMenu()`

Delete menu item:

```typescript
import { useDeleteMenu } from '../hooks/useNavigationMenus'

function DeleteButton({ menuId }) {
  const deleteMenu = useDeleteMenu()
  const token = localStorage.getItem('token')

  const handleDelete = async () => {
    if (confirm('Delete this menu?')) {
      await deleteMenu.mutateAsync({ id: menuId, token })
    }
  }

  return <button onClick={handleDelete}>Delete</button>
}
```

### `useToggleMenuActive()`

Toggle active/inactive state:

```typescript
import { useToggleMenuActive } from '../hooks/useNavigationMenus'

function ToggleButton({ menuId, isActive }) {
  const toggleActive = useToggleMenuActive()
  const token = localStorage.getItem('token')

  const handleToggle = async () => {
    await toggleActive.mutateAsync({
      id: menuId,
      isActive: !isActive,
      token
    })
  }

  return (
    <button onClick={handleToggle}>
      {isActive ? 'Hide' : 'Show'}
    </button>
  )
}
```

### `useReorderMenus()`

Reorder menus:

```typescript
import { useReorderMenus } from '../hooks/useNavigationMenus'

function ReorderMenus({ menus }) {
  const reorderMenus = useReorderMenus()
  const token = localStorage.getItem('token')

  const handleDrop = async (newOrder) => {
    const items = newOrder.map((menu, index) => ({
      id: menu.id,
      display_order: index + 1
    }))

    await reorderMenus.mutateAsync({ items, token })
  }

  return <DraggableList items={menus} onDrop={handleDrop} />
}
```

### `useNavigationSelectors()`

Access Zustand store with convenience hook:

```typescript
import { useNavigationSelectors } from '../hooks/useNavigationMenus'

function MenuComponent() {
  const {
    menus,
    isLoading,
    error,
    selectedSchoolId,
    getMenuById,
    getTopLevelMenus,
    getActiveMenus
  } = useNavigationSelectors()

  // Use selectors
  const menu = getMenuById('some-id')
  const topLevelMenus = getTopLevelMenus()
  const activeMenus = getActiveMenus()

  return (
    <div>
      {activeMenus.map(menu => (
        <MenuItem key={menu.id} item={menu} />
      ))}
    </div>
  )
}
```

## Usage Patterns

### Pattern 1: Public Menu Display

For displaying menus to public users:

```typescript
import { useNavigationMenus } from '../hooks/useNavigationMenus'
import { getMenuBehavior } from '../utils/menuBehavior'

function PublicMenu() {
  const { data: menus, isLoading } = useNavigationMenus()

  if (isLoading) return <MenuSkeleton />

  return (
    <nav>
      {menus?.map(menu => {
        const behavior = getMenuBehavior(menu)

        // Handle different menu types
        if (behavior.type === 'external') {
          return <ExternalLink key={menu.id} menu={menu} />
        }

        if (behavior.type === 'dropdown') {
          return <DropdownMenu key={menu.id} menu={menu} />
        }

        return <InternalLink key={menu.id} menu={menu} />
      })}
    </nav>
  )
}
```

### Pattern 2: Admin CRUD Operations

For admin menu management:

```typescript
import {
  useAdminNavigationMenus,
  useCreateMenu,
  useUpdateMenu,
  useDeleteMenu,
  useToggleMenuActive
} from '../hooks/useNavigationMenus'

function AdminMenuManager() {
  const token = localStorage.getItem('token')
  const schoolId = 'your-school-id'

  // Fetch all menus (including inactive)
  const { data: menus, isLoading } = useAdminNavigationMenus(schoolId, token)

  // Mutations
  const createMenu = useCreateMenu()
  const updateMenu = useUpdateMenu()
  const deleteMenu = useDeleteMenu()
  const toggleActive = useToggleMenuActive()

  const handleCreate = async (data) => {
    await createMenu.mutateAsync({ data, token })
  }

  const handleUpdate = async (id, updates) => {
    await updateMenu.mutateAsync({ id, data: updates, token })
  }

  const handleDelete = async (id) => {
    await deleteMenu.mutateAsync({ id, token })
  }

  const handleToggle = async (id, isActive) => {
    await toggleActive.mutateAsync({ id, isActive, token })
  }

  if (isLoading) return <Spinner />

  return (
    <div>
      <MenuTree
        menus={menus}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onToggle={handleToggle}
      />
      <AddMenuForm onSubmit={handleCreate} />
    </div>
  )
}
```

### Pattern 3: Accessing Store Directly

When you need direct store access without React Query:

```typescript
import { useNavigationStore } from '../stores/useNavigationStore'

function QuickMenuAccess() {
  // Direct store access (no API call)
  const menus = useNavigationStore(state => state.menus)
  const getMenuById = useNavigationStore(state => state.getMenuById)

  // Instant access to cached data
  const menu = getMenuById('some-id')

  return <div>{menu?.title}</div>
}
```

### Pattern 4: Combining Both

Using both for optimal performance:

```typescript
import { useNavigationMenus, useNavigationSelectors } from '../hooks/useNavigationMenus'

function HybridComponent() {
  // React Query handles fetching
  const { isLoading, error } = useNavigationMenus(schoolId)

  // Zustand provides instant access to data
  const { menus, getActiveMenus } = useNavigationSelectors()

  // No loading state for cached data
  const activeMenus = getActiveMenus()

  if (isLoading && menus.length === 0) {
    return <Skeleton />
  }

  return (
    <div>
      {activeMenus.map(menu => (
        <MenuItem key={menu.id} item={menu} />
      ))}
    </div>
  )
}
```

## Error Handling

All hooks automatically handle errors and update Zustand store:

```typescript
import { useNavigationSelectors } from '../hooks/useNavigationMenus'

function ErrorDisplay() {
  const { error } = useNavigationSelectors()

  if (error) {
    return (
      <div className="error">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    )
  }

  return null
}
```

## Loading States

```typescript
import { useNavigationMenus, useNavigationSelectors } from '../hooks/useNavigationMenus'

function LoadingAwareComponent() {
  const { isLoading: queryLoading } = useNavigationMenus()
  const { isLoading: storeLoading, menus } = useNavigationSelectors()

  // Query loading (initial fetch)
  if (queryLoading && menus.length === 0) {
    return <FullPageLoader />
  }

  // Background refetch
  if (queryLoading) {
    return (
      <div>
        <RefreshIndicator />
        <MenuList menus={menus} />
      </div>
    )
  }

  return <MenuList menus={menus} />
}
```

## Best Practices

1. **Use React Query hooks for API operations**
   - Fetching data
   - Creating/updating/deleting
   - Automatic cache management

2. **Use Zustand selectors for UI state**
   - Accessing cached data
   - Utility functions
   - Fast local updates

3. **Token Management**
   - Store JWT token in localStorage
   - Pass token to mutation hooks
   - Handle token expiration

4. **School ID**
   - Store selected school in Zustand (persisted)
   - Pass to query hooks
   - Update when user switches schools

5. **Error Handling**
   - Display errors from Zustand store
   - Provide retry mechanisms
   - Clear errors after resolution

## Next Steps

1. Update admin navigation manager to use these hooks
2. Update frontend header to fetch from API
3. Start Django backend server
4. Test complete integration
5. Add loading skeletons and error boundaries
6. Implement optimistic updates for better UX
