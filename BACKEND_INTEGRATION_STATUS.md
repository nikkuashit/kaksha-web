# Backend Integration Status

## ✅ Backend API Already Implemented

The Django backend has **complete CMS menu support** already implemented and ready to use!

### Available API Endpoints

Base URL: `http://localhost:8000/api/cms/`

#### 1. Navigation Menu Endpoints

```
GET    /api/cms/navigation-menus/          - List all navigation menus
POST   /api/cms/navigation-menus/          - Create new menu item (Admin only)
GET    /api/cms/navigation-menus/{id}/     - Get specific menu item
PUT    /api/cms/navigation-menus/{id}/     - Update menu item (Admin only)
PATCH  /api/cms/navigation-menus/{id}/     - Partial update (Admin only)
DELETE /api/cms/navigation-menus/{id}/     - Delete menu item (Admin only)
```

#### 2. Query Parameters

```
?school=<uuid>              - Filter by school
?menu_type=page             - Filter by type (page, section, dropdown, external)
?is_active=true             - Filter active/inactive
?show_in_navigation=true    - Filter by navigation visibility
?show_in_footer=true        - Filter by footer visibility
?parent=null                - Get top-level menus only
?parent=<uuid>              - Get children of specific parent
?search=<term>              - Search in title, slug, description
?ordering=display_order     - Order results
```

#### 3. Example API Responses

**List Navigation Menus:**
```json
GET /api/cms/navigation-menus/?parent=null&show_in_navigation=true

{
  "count": 5,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": "uuid-here",
      "organization": "org-uuid",
      "school": "school-uuid",
      "parent": null,
      "title": "About Us",
      "slug": "about-us",
      "href": "/about-us",
      "icon": "",
      "description": "",
      "menu_type": "dropdown",
      "is_external": false,
      "external_url": "",
      "open_in_new_tab": false,
      "show_in_navigation": true,
      "show_in_footer": true,
      "show_in_landing_page": false,
      "display_order": 1,
      "is_active": true,
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:30:00Z",
      "children": [
        {
          "id": "child-uuid",
          "title": "Our Story",
          "slug": "our-story",
          "href": "/about-us/our-story",
          "menu_type": "page",
          "display_order": 1,
          "is_active": true
        },
        {
          "id": "child-uuid-2",
          "title": "Leadership",
          "slug": "leadership",
          "href": "/about-us/leadership",
          "menu_type": "page",
          "display_order": 2,
          "is_active": true
        }
      ]
    }
  ]
}
```

**Create Menu Item:**
```json
POST /api/cms/navigation-menus/
Authorization: Bearer <admin-token>

{
  "organization": "org-uuid",
  "school": "school-uuid",
  "parent": null,
  "title": "Academics",
  "slug": "academics",
  "href": "/academics",
  "menu_type": "page",
  "is_external": false,
  "show_in_navigation": true,
  "display_order": 2
}
```

**External Link Example:**
```json
POST /api/cms/navigation-menus/

{
  "organization": "org-uuid",
  "school": "school-uuid",
  "title": "CBSE Portal",
  "slug": "cbse-portal",
  "href": "",
  "menu_type": "external",
  "is_external": true,
  "external_url": "https://cbse.gov.in",
  "open_in_new_tab": true,
  "show_in_navigation": true,
  "display_order": 5
}
```

### Backend Features Already Implemented

#### ✅ NavigationMenu Model (cms/models.py:16-82)
- Hierarchical structure with self-referencing `parent` field
- All required fields: title, slug, href, icon, description
- Menu type choices: page, section, dropdown, external
- External link support with `is_external`, `external_url`, `open_in_new_tab`
- Display settings: `show_in_navigation`, `show_in_footer`, `show_in_landing_page`
- Ordering via `display_order`
- Active/inactive state
- Multi-tenancy: organization and school foreign keys
- Timestamps: created_at, updated_at

#### ✅ NavigationMenuSerializer (cms/serializers.py:7-26)
- Recursive serialization with `children` field
- Automatically includes child menu items
- Filters to show only active children
- Read-only fields for id, timestamps

#### ✅ NavigationMenuViewSet (cms/views.py:13-42)
- Full CRUD operations
- Permission: Public read, Admin/Staff write
- Filtering: school, menu_type, is_active, show_in_navigation, show_in_footer, parent
- Search: title, slug, description
- Ordering: display_order, title, created_at
- Smart queryset filtering:
  - `?parent=null` returns only top-level menus
  - Non-staff users see only active menus
  - Staff users see all menus (including inactive)

#### ✅ Permissions (cms/permissions.py:6-35)
- `IsAdminOrStaffOrReadOnly` custom permission
- Public GET requests allowed (unauthenticated)
- POST/PUT/PATCH/DELETE requires authentication + staff/superuser

#### ✅ URL Configuration
- Registered at `/api/cms/navigation-menus/`
- Uses Django REST Framework's DefaultRouter
- Automatic URL generation for all CRUD operations

### Other CMS Models Available

The backend also includes complete models for:

1. **Page** - Static pages with SEO metadata
2. **Section** - Dynamic content sections (hero, about, features, etc.)
3. **Gallery** - Photo galleries with cover images
4. **GalleryImage** - Individual images in galleries
5. **Document** - File uploads with categorization

All have similar REST API endpoints with ViewSets and Serializers.

## 🔌 Frontend Integration Needed

### 1. API Service Layer

Create API service to communicate with backend:

```typescript
// src/services/api/navigationMenuService.ts

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export interface NavigationMenuItem {
  id: string
  organization: string
  school: string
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

export const navigationMenuService = {
  // Get all navigation menus (public)
  async getMenus(schoolId?: string, filters?: Record<string, any>) {
    const params = new URLSearchParams({
      parent: 'null', // Top-level only
      show_in_navigation: 'true',
      ...filters
    })

    if (schoolId) params.set('school', schoolId)

    const response = await axios.get(
      `${API_BASE_URL}/api/cms/navigation-menus/?${params.toString()}`
    )
    return response.data
  },

  // Get menu tree (hierarchical)
  async getMenuTree(schoolId?: string) {
    const params = new URLSearchParams({
      parent: 'null',
      show_in_navigation: 'true'
    })

    if (schoolId) params.set('school', schoolId)

    const response = await axios.get(
      `${API_BASE_URL}/api/cms/navigation-menus/?${params.toString()}`
    )
    return response.data.results
  },

  // Create menu item (admin only)
  async createMenu(data: Partial<NavigationMenuItem>, token: string) {
    const response = await axios.post(
      `${API_BASE_URL}/api/cms/navigation-menus/`,
      data,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    return response.data
  },

  // Update menu item (admin only)
  async updateMenu(id: string, data: Partial<NavigationMenuItem>, token: string) {
    const response = await axios.patch(
      `${API_BASE_URL}/api/cms/navigation-menus/${id}/`,
      data,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
    return response.data
  },

  // Delete menu item (admin only)
  async deleteMenu(id: string, token: string) {
    await axios.delete(
      `${API_BASE_URL}/api/cms/navigation-menus/${id}/`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    )
  },

  // Reorder menu items (admin only)
  async reorderMenus(items: Array<{ id: string; display_order: number }>, token: string) {
    // This would need a custom endpoint or multiple PATCH requests
    const promises = items.map(item =>
      axios.patch(
        `${API_BASE_URL}/api/cms/navigation-menus/${item.id}/`,
        { display_order: item.display_order },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
    )
    await Promise.all(promises)
  }
}
```

### 2. React Query Hooks

```typescript
// src/hooks/useNavigationMenus.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { navigationMenuService } from '../services/api/navigationMenuService'

export function useNavigationMenus(schoolId?: string) {
  return useQuery({
    queryKey: ['navigation-menus', schoolId],
    queryFn: () => navigationMenuService.getMenuTree(schoolId),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useCreateMenu() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ data, token }: { data: any; token: string }) =>
      navigationMenuService.createMenu(data, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['navigation-menus'] })
    },
  })
}

export function useUpdateMenu() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data, token }: { id: string; data: any; token: string }) =>
      navigationMenuService.updateMenu(id, data, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['navigation-menus'] })
    },
  })
}

export function useDeleteMenu() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, token }: { id: string; token: string }) =>
      navigationMenuService.deleteMenu(id, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['navigation-menus'] })
    },
  })
}
```

### 3. Update Admin Navigation Manager

Update `/src/routes/admin/navigation.tsx` to use real API:

```typescript
import { useNavigationMenus, useCreateMenu, useUpdateMenu, useDeleteMenu } from '../../hooks/useNavigationMenus'

function NavigationManager() {
  const { data: menus, isLoading } = useNavigationMenus(schoolId)
  const createMenu = useCreateMenu()
  const updateMenu = useUpdateMenu()
  const deleteMenu = useDeleteMenu()

  // Rest of component using real data...
}
```

### 4. Update Frontend Header

Update `/src/components/molecules/EnhancedSchoolMenu.tsx` to fetch from API:

```typescript
import { useNavigationMenus } from '../../hooks/useNavigationMenus'

export function EnhancedSchoolMenu({ schoolId }: { schoolId: string }) {
  const { data: menus, isLoading } = useNavigationMenus(schoolId)

  if (isLoading) return <MenuSkeleton />

  // Render menus using data from API...
}
```

## 🚀 Next Steps

1. **Install Dependencies**
   ```bash
   cd stvincentpallottischoolkorba-ui
   npm install axios @tanstack/react-query
   ```

2. **Environment Variables**
   Create `.env` file:
   ```
   VITE_API_BASE_URL=http://localhost:8000
   ```

3. **Setup React Query**
   Update `src/main.tsx`:
   ```typescript
   import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

   const queryClient = new QueryClient()

   root.render(
     <QueryClientProvider client={queryClient}>
       <App />
     </QueryClientProvider>
   )
   ```

4. **Start Django Backend**
   ```bash
   cd stvincentpallottischoolkorba-api
   /Users/ashitrai/Library/Python/3.9/bin/pipenv run python manage.py runserver
   ```

5. **Test Integration**
   - Visit `http://localhost:8000/swagger/` to see API docs
   - Test endpoints with Swagger UI
   - Create test menu items via admin panel or API
   - Frontend should automatically fetch and display menus

## 📊 API Documentation

Full API documentation available at:
- Swagger UI: `http://localhost:8000/swagger/`
- ReDoc: `http://localhost:8000/redoc/`
- Django Admin: `http://localhost:8000/admin/`

## ✅ Summary

The backend is **100% ready** for menu integration! It has:
- ✅ Complete NavigationMenu model with hierarchy
- ✅ REST API with all CRUD operations
- ✅ Recursive serialization for nested menus
- ✅ Filtering, searching, ordering
- ✅ Permission controls (public read, admin write)
- ✅ Multi-tenancy support (organization/school)
- ✅ All fields needed for smart menu behavior

All that's needed is frontend integration with API calls!
