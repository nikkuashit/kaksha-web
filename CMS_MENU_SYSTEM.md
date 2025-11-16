# CMS Menu System Design

## Overview
Dynamic navigation menu system that supports hierarchical menus with parent-child relationships, external links, and intelligent routing behavior.

## Menu Types & Behaviors

### 1. **Single Child Menu**
When a parent menu has exactly one child:
- **Behavior**: Clicking parent directly navigates to the child page
- **UI**: No dropdown indicator shown
- **Example**: "About Us" (parent) → "Our Story" (single child)
  - Clicking "About Us" goes directly to `/about-us/our-story`

### 2. **Multiple Children Menu (Dropdown)**
When a parent menu has 2+ children:
- **Behavior**: Clicking parent shows dropdown with all children
- **UI**: Dropdown chevron/arrow indicator shown
- **Example**: "Academics" (parent) → ["Curriculum", "Departments", "Exam Results"]
  - Clicking "Academics" shows dropdown menu

### 3. **External Link Menu**
Menu item that links to external website:
- **Behavior**: Clicking opens external URL (new tab or same tab based on config)
- **UI**: External link icon shown
- **Example**: "CBSE Portal" → `https://cbse.gov.in`

### 4. **Direct Page Link**
Menu item with no children:
- **Behavior**: Direct navigation to internal page
- **UI**: Simple link
- **Example**: "Contact Us" → `/contact`

## Data Structure

### NavigationMenu Model (Backend)
```python
class NavigationMenu(models.Model):
    id = UUIDField(primary_key=True)
    organization = ForeignKey('Organization')
    school = ForeignKey('School')
    parent = ForeignKey('self', null=True, blank=True)  # Hierarchical structure

    # Content
    title = CharField(max_length=100)
    slug = SlugField()
    href = CharField(max_length=255, blank=True)  # Internal path
    icon = CharField(max_length=50, blank=True)
    description = TextField(blank=True)

    # Type determination
    menu_type = CharField(choices=[
        ('page', 'Page'),           # Links to internal page
        ('section', 'Section'),     # Links to page section
        ('dropdown', 'Dropdown'),   # Has children (computed)
        ('external', 'External Link')
    ])

    # External link settings
    is_external = BooleanField(default=False)
    external_url = URLField(blank=True)
    open_in_new_tab = BooleanField(default=False)

    # Display settings
    show_in_navigation = BooleanField(default=True)
    show_in_footer = BooleanField(default=False)
    show_in_landing_page = BooleanField(default=False)
    display_order = IntegerField(default=0)
    is_active = BooleanField(default=True)

    # Linked page (optional)
    page = ForeignKey('cms.Page', null=True, blank=True)
```

### Frontend Menu Structure (API Response)
```typescript
interface MenuItem {
  id: string
  title: string
  slug: string
  href: string
  icon?: string
  description?: string

  // Type & behavior
  menuType: 'page' | 'section' | 'dropdown' | 'external'
  isExternal: boolean
  externalUrl?: string
  openInNewTab: boolean

  // Children (hierarchical)
  children?: MenuItem[]

  // Computed properties
  hasChildren: boolean
  childCount: number

  // Display
  displayOrder: number
  isActive: boolean
}
```

## Menu Behavior Logic

### Determining Menu Behavior
```typescript
function getMenuBehavior(menu: MenuItem): MenuBehavior {
  // External link - always redirect
  if (menu.isExternal && menu.externalUrl) {
    return {
      type: 'external',
      action: () => window.open(menu.externalUrl, menu.openInNewTab ? '_blank' : '_self')
    }
  }

  // No children - direct navigation
  if (!menu.children || menu.children.length === 0) {
    return {
      type: 'direct',
      action: () => navigate(menu.href)
    }
  }

  // Single child - navigate to child directly
  if (menu.children.length === 1) {
    return {
      type: 'single-child',
      action: () => navigate(menu.children[0].href)
    }
  }

  // Multiple children - show dropdown
  return {
    type: 'dropdown',
    action: () => toggleDropdown(menu.id)
  }
}
```

## API Endpoints

### 1. Get Navigation Menu (Public)
```http
GET /api/cms/navigation/
GET /api/cms/navigation/?school=<school_id>

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "About Us",
      "slug": "about-us",
      "href": "/about-us",
      "menuType": "dropdown",
      "children": [
        {
          "id": "uuid",
          "title": "Our Story",
          "slug": "our-story",
          "href": "/about-us/our-story",
          "menuType": "page"
        },
        {
          "id": "uuid",
          "title": "Leadership",
          "slug": "leadership",
          "href": "/about-us/leadership",
          "menuType": "page"
        }
      ],
      "displayOrder": 1
    },
    {
      "id": "uuid",
      "title": "CBSE Portal",
      "slug": "cbse-portal",
      "href": "",
      "menuType": "external",
      "isExternal": true,
      "externalUrl": "https://cbse.gov.in",
      "openInNewTab": true,
      "displayOrder": 5
    }
  ]
}
```

### 2. Create Menu Item (Admin)
```http
POST /api/cms/navigation/

Request:
{
  "title": "Academics",
  "slug": "academics",
  "menuType": "dropdown",
  "parent": null,
  "displayOrder": 2,
  "showInNavigation": true,
  "isExternal": false
}

Response:
{
  "success": true,
  "message": "Menu item created successfully",
  "data": { /* MenuItem */ }
}
```

### 3. Update Menu Item (Admin)
```http
PUT /api/cms/navigation/{id}/
PATCH /api/cms/navigation/{id}/

Request:
{
  "title": "About School",
  "displayOrder": 1
}
```

### 4. Delete Menu Item (Admin)
```http
DELETE /api/cms/navigation/{id}/

Response:
{
  "success": true,
  "message": "Menu item deleted successfully"
}
```

### 5. Reorder Menu Items (Admin)
```http
POST /api/cms/navigation/reorder/

Request:
{
  "items": [
    { "id": "uuid1", "displayOrder": 1 },
    { "id": "uuid2", "displayOrder": 2 },
    { "id": "uuid3", "displayOrder": 3 }
  ]
}
```

### 6. Get Menu Tree (Hierarchical)
```http
GET /api/cms/navigation/tree/

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "About Us",
      "children": [
        {
          "id": "uuid",
          "title": "Our Story",
          "children": []
        }
      ]
    }
  ]
}
```

## Frontend Components

### 1. Enhanced School Header (Dynamic Menu)
```typescript
// src/components/molecules/EnhancedSchoolMenu.tsx - Update

interface MenuItemProps {
  item: MenuItem
  isActive: boolean
}

function DynamicMenuItem({ item, isActive }: MenuItemProps) {
  const behavior = getMenuBehavior(item)

  // External link
  if (behavior.type === 'external') {
    return (
      <a
        href={item.externalUrl}
        target={item.openInNewTab ? '_blank' : '_self'}
        rel="noopener noreferrer"
        className="menu-item external"
      >
        {item.title}
        <ExternalLink className="w-4 h-4" />
      </a>
    )
  }

  // Single child - direct link to child
  if (behavior.type === 'single-child' && item.children?.[0]) {
    return (
      <Link to={item.children[0].href} className="menu-item">
        {item.title}
      </Link>
    )
  }

  // Multiple children - dropdown
  if (behavior.type === 'dropdown') {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>
          {item.title}
          <ChevronDown className="w-4 h-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {item.children?.map(child => (
            <DropdownMenuItem key={child.id}>
              <Link to={child.href}>{child.title}</Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  // Direct navigation
  return (
    <Link to={item.href} className="menu-item">
      {item.title}
    </Link>
  )
}
```

### 2. Admin Menu Management Interface
```typescript
// src/routes/admin/navigation.tsx

interface MenuFormData {
  title: string
  slug: string
  menuType: 'page' | 'section' | 'external'
  parent: string | null
  href?: string
  externalUrl?: string
  openInNewTab: boolean
  showInNavigation: boolean
  showInFooter: boolean
  displayOrder: number
}

function NavigationManager() {
  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isCreating, setIsCreating] = useState(false)
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null)

  // Fetch menus
  useEffect(() => {
    fetchMenus()
  }, [])

  const fetchMenus = async () => {
    const response = await fetch('/api/cms/navigation/tree/')
    const data = await response.json()
    setMenus(data.data)
  }

  return (
    <div>
      <MenuTree
        items={menus}
        onEdit={setEditingMenu}
        onDelete={handleDelete}
        onReorder={handleReorder}
      />

      {(isCreating || editingMenu) && (
        <MenuForm
          menu={editingMenu}
          parentOptions={menus}
          onSave={handleSave}
          onCancel={() => {
            setIsCreating(false)
            setEditingMenu(null)
          }}
        />
      )}
    </div>
  )
}
```

## Business Rules

### 1. Menu Hierarchy
- Maximum 3 levels deep (parent → child → grandchild)
- Parent can have unlimited children
- Child can also have children (becomes dropdown)

### 2. Automatic Type Detection
- `menuType` is automatically set based on:
  - Has children → `dropdown`
  - `isExternal=true` → `external`
  - Linked to page → `page`

### 3. Slug Generation
- Auto-generated from title if not provided
- Must be unique within same parent
- Full path: `parent-slug/child-slug`

### 4. Display Order
- Auto-incremented by default
- Can be manually reordered via drag-and-drop
- Siblings ordered by `display_order` ASC

### 5. Deletion Rules
- Deleting parent with children: Options
  - **Cascade**: Delete all children
  - **Promote**: Make children top-level
  - **Prevent**: Block deletion if has children

### 6. Active/Inactive State
- Inactive menus hidden from public navigation
- Inactive parent hides all children
- Admin can preview inactive menus

## Example Menu Structures

### Example 1: Mixed Menu Types
```
Home (page)
About Us (dropdown - 2 children)
  ├─ Our Story (page)
  └─ Leadership (page)
Academics (single child - redirects to Curriculum)
  └─ Curriculum (page)
Admissions (page)
CBSE Portal (external link)
Contact (page)
```

### Example 2: Deep Hierarchy
```
About Us (dropdown)
  ├─ Our Story (page)
  ├─ Leadership (dropdown)
  │   ├─ Principal (page)
  │   ├─ Vice Principal (page)
  │   └─ Faculty (page)
  └─ Infrastructure (page)
```

## Implementation Checklist

### Backend (Django)
- [ ] Update NavigationMenu serializer with computed fields
- [ ] Add `get_children_count()` method
- [ ] Implement tree endpoint with nested serialization
- [ ] Add reorder endpoint
- [ ] Add validation for hierarchy depth
- [ ] Implement cascade/promote deletion logic

### Frontend (React)
- [ ] Create navigation API service
- [ ] Update EnhancedSchoolMenu to use API
- [ ] Implement menu behavior logic
- [ ] Create admin navigation manager
- [ ] Build menu form with parent selector
- [ ] Add drag-and-drop reordering
- [ ] Implement tree view with expand/collapse
- [ ] Add menu preview feature

### Testing
- [ ] Test single child redirect behavior
- [ ] Test dropdown with multiple children
- [ ] Test external links (new tab/same tab)
- [ ] Test menu reordering
- [ ] Test hierarchy depth limits
- [ ] Test deletion scenarios
- [ ] Test responsive menu on mobile

## UI/UX Considerations

### Public Navigation
- Show loading skeleton while fetching menus
- Smooth dropdown animations
- Highlight active menu item
- Mobile hamburger menu with collapsible sections
- Search functionality for large menus

### Admin Interface
- Visual tree representation
- Drag-and-drop intuitive ordering
- Inline editing for quick changes
- Bulk actions (activate/deactivate multiple)
- Preview menu before publishing
- Duplicate menu item functionality
- Import/export menu structure

## Performance Optimization

### Caching Strategy
- Cache full menu tree for 15 minutes
- Invalidate cache on menu CRUD operations
- Per-school menu caching
- Client-side caching with `react-query`

### Database Optimization
- Index on `organization`, `school`, `parent`, `display_order`
- Eager load children with `prefetch_related`
- Limit query depth to prevent N+1

### Frontend Optimization
- Lazy load dropdown content
- Prefetch menu data on app load
- Memoize menu behavior calculations
- Virtual scrolling for large menus (100+ items)
