# Testing Guide - Navigation Menu Integration

## Current Status

✅ Frontend fully integrated with React Query + Zustand
✅ Backend API running on `http://localhost:8000`
✅ Drag-and-drop reordering working
⚠️ **Mock authentication** - View-only mode in admin panel

## Quick Start Testing

### 1. Access Django Admin Panel

Open: `http://localhost:8000/admin/`

**Create superuser** (if not already created):
```bash
cd /Users/ashitrai/Development/study/personal/school-website/stvincentpallottischoolkorba-api
/Users/ashitrai/Library/Python/3.9/bin/pipenv run python manage.py createsuperuser
```

### 2. Create Test Organization & School

1. Go to: `http://localhost:8000/admin/tenants/organization/`
2. Click "Add Organization"
3. Fill in:
   - Name: "Test School System"
   - Slug: "test-system"
   - Save

4. Go to: `http://localhost:8000/admin/tenants/school/`
5. Click "Add School"
6. Fill in:
   - Organization: Select "Test School System"
   - Name: "St. Vincent Pallotti School"
   - Slug: "st-vincent"
   - City: "Korba"
   - State: "Chhattisgarh"
   - Save and note the UUID

### 3. Create Navigation Menu Items

Go to: `http://localhost:8000/admin/cms/navigationmenu/`

**Create Top-Level Menu Items:**

#### Menu 1: Home
- Organization: Test School System
- School: St. Vincent Pallotti School
- Parent: (empty)
- Title: "Home"
- Slug: "home"
- Href: "/"
- Menu type: Page
- Is external: ❌
- Show in navigation: ✅
- Is active: ✅
- Display order: 1

#### Menu 2: About Us (with children)
- Organization: Test School System
- School: St. Vincent Pallotti School
- Parent: (empty)
- Title: "About Us"
- Slug: "about-us"
- Href: "/about-us"
- Menu type: Dropdown
- Is external: ❌
- Show in navigation: ✅
- Is active: ✅
- Display order: 2

**Then create children of "About Us":**

##### Child 1: Our Story
- Parent: About Us
- Title: "Our Story"
- Slug: "our-story"
- Href: "/about-us/our-story"
- Menu type: Page
- Display order: 1

##### Child 2: Leadership
- Parent: About Us
- Title: "Leadership"
- Slug: "leadership"
- Href: "/about-us/leadership"
- Menu type: Page
- Display order: 2

#### Menu 3: Academics (single child)
- Parent: (empty)
- Title: "Academics"
- Slug: "academics"
- Href: "/academics"
- Menu type: Dropdown
- Display order: 3

**Create single child:**

##### Child: Curriculum
- Parent: Academics
- Title: "Curriculum"
- Slug: "curriculum"
- Href: "/academics/curriculum"
- Menu type: Page
- Display order: 1

#### Menu 4: CBSE Portal (external link)
- Parent: (empty)
- Title: "CBSE Portal"
- Slug: "cbse-portal"
- Href: (empty)
- Menu type: External Link
- Is external: ✅
- External URL: "https://cbse.gov.in"
- Open in new tab: ✅
- Display order: 4

#### Menu 5: Contact
- Parent: (empty)
- Title: "Contact"
- Slug: "contact"
- Href: "/contact"
- Menu type: Page
- Display order: 5

### 4. Test in Frontend Admin Panel

1. Visit: `http://localhost:5174/auth`
2. Sign in (creates mock token)
3. Click "Navigation" in sidebar
4. You should see all your created menu items!

**Test Features:**
- ✅ View menu structure
- ✅ See badges (External, Single Child, Dropdown)
- ✅ Expand/collapse items with children
- ✅ Drag-and-drop to reorder (saves to API!)
- ⚠️ Create/Edit/Delete requires real JWT token

### 5. View on Public Website

Update `src/routes/admin/navigation.tsx` line 63:
```typescript
const schoolId = 'YOUR-ACTUAL-SCHOOL-UUID' // Replace with UUID from Django admin
```

Then the public header will fetch and display the menus!

## Testing Drag-and-Drop

1. Go to admin navigation panel
2. Grab a menu item by the grip handle (⋮⋮)
3. Drag it up or down
4. Release
5. Check Django admin - order should be updated!

**Behind the scenes:**
- Optimistic UI update (instant feedback)
- API call to update all display_order values
- Zustand store updated
- React Query cache invalidated
- If error: UI reverts to original order

## Testing Menu Behaviors

### Single Child Redirect
1. Create a parent with exactly 1 child
2. Badge shows: "Single Child → Direct Link"
3. On public site: Clicking parent goes directly to child page
4. No dropdown shown

### Multiple Children Dropdown
1. Create a parent with 2+ children
2. Badge shows: "Dropdown (N items)"
3. On public site: Clicking parent shows dropdown menu
4. Chevron indicator visible

### External Link
1. Create menu with external URL
2. Badge shows: "External" with icon
3. On public site: Opens external site in new/same tab
4. External link icon visible

## API Endpoints for Testing

### Get All Menus (Public)
```bash
curl http://localhost:8000/api/cms/navigation-menus/?parent=null&show_in_navigation=true
```

### Get Specific School's Menus
```bash
curl http://localhost:8000/api/cms/navigation-menus/?school=YOUR-SCHOOL-UUID&parent=null
```

### Search Menus
```bash
curl http://localhost:8000/api/cms/navigation-menus/?search=about
```

### Get Menu Tree (What Frontend Uses)
```bash
curl http://localhost:8000/api/cms/navigation-menus/?parent=null&show_in_navigation=true&ordering=display_order
```

## Common Issues & Solutions

### Issue: 401 Unauthorized on mutations
**Cause:** Mock JWT token not accepted
**Solution:** Use Django admin for CRUD operations, or implement real JWT auth

### Issue: Empty menu list
**Cause:** No menus created yet, or wrong school ID
**Solution:** Create menus in Django admin, check school UUID

### Issue: Drag-and-drop not working
**Cause:** Missing @dnd-kit package
**Solution:** Already installed, should work

### Issue: Changes not reflecting
**Cause:** React Query cache
**Solution:** Refresh page, or wait for auto-refetch

## Next Steps for Production

1. **Implement Real Authentication**
   - Set up JWT token generation on login
   - Store real tokens (not mock)
   - Update auth.tsx to get real tokens from Django

2. **Get Org/School from Context**
   - Create auth context with user info
   - Pass org/school IDs to components
   - Remove hardcoded test IDs

3. **Update Public Header**
   - Fetch menus from API in EnhancedSchoolMenu
   - Remove static menu data
   - Use getMenuBehavior for smart rendering

4. **Add Features**
   - Menu icons
   - Menu descriptions
   - Landing page sections
   - Footer menus
   - Breadcrumbs

## Quick Reference

**Frontend Dev Server:** `http://localhost:5174`
**Backend API:** `http://localhost:8000`
**Django Admin:** `http://localhost:8000/admin/`
**API Docs:** `http://localhost:8000/swagger/`
**Navigation API:** `http://localhost:8000/api/cms/navigation-menus/`

**Key Files:**
- Admin Panel: `src/routes/admin/navigation.tsx`
- API Service: `src/services/api/navigationMenuService.ts`
- React Query Hooks: `src/hooks/useNavigationMenus.ts`
- Zustand Store: `src/stores/useNavigationStore.ts`
- Backend Views: `cms/views.py`
- Backend Models: `cms/models.py`
