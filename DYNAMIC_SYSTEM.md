# Dynamic School Website System

## Overview

This system has been transformed into a **fully dynamic, JSON-driven application** where everything from navigation menus to page content is controlled through configuration files. Each school can have its own JSON file that defines its structure, content, and behavior.

## Key Features

### 🔄 **Dynamic Navigation**
- Navigation menus are generated from JSON configuration
- Menu items can be toggled on/off via `showInNavigation` flag
- Support for internal pages and external links
- Active states and routing handled automatically

### 📄 **Dynamic Pages & Sections**
- Content sections can be controlled via `showInLandingPage` flag
- Each section has `order`, `enabled`, and `type` properties
- Sections can belong to specific menu items
- Custom layouts and settings per section

### 🎨 **Template System**
- **Atoms**: Button, Badge, Card, TiltedCard, SectionTitle, FilterBadge
- **Molecules**: HeroSection, AboutSection, NewsSection, etc.
- **Organisms**: DynamicSectionRenderer, DynamicNavigation
- **Templates**: HomeTemplate (landing page), PageTemplate (individual pages)

## File Structure

```
src/
├── components/
│   ├── atoms/           # Basic UI components
│   ├── molecules/       # Feature components
│   ├── organisms/       # Complex component compositions
│   └── templates/       # Page layouts
├── types/
│   └── school.types.ts  # TypeScript interfaces
├── services/
│   └── api/
│       └── schoolApi.ts # Data fetching logic
├── hooks/
│   └── useSchoolData.ts # Data fetching hook
└── routes/
    ├── index.tsx        # Home route (/)
    └── $slug.tsx        # Dynamic routes (/:slug)

public/
└── data/
    ├── stvincentpallottikorba.json  # Main school data
    └── demo-school.json             # Example additional school
```

## Configuration Structure

### Menu Items
```json
{
  "id": "unique-id",
  "title": "Display Name",
  "slug": "url-slug", 
  "type": "page|section",
  "showInNavigation": true,     // Show in nav menu
  "showInLandingPage": false,   // Show on home page
  "order": 1,                   // Display order
  "icon": "icon-name",
  "description": "Menu description"
}
```

### Page Sections
```json
{
  "id": "section-id",
  "menuItemId": "related-menu-id",
  "type": "hero|about|news|courses|events|gallery|contact|custom",
  "title": "Section Title",
  "showInLandingPage": true,    // Include on home page
  "order": 1,                   // Display order
  "enabled": true,              // Enable/disable section
  "content": { /* section-specific data */ },
  "settings": {
    "layout": "default|grid|carousel|list",
    "columns": 3,
    "showTitle": true,
    "backgroundColor": "#color",
    "backgroundImage": "url"
  }
}
```

## Routing Logic

### Home Page (`/`)
- Shows sections where `showInLandingPage: true`
- Sections ordered by `order` property
- Always loads from `stvincentpallottikorba.json`

### Dynamic Pages (`/:slug`)
- Finds menu item matching the slug
- If `type: "section"` and `showInLandingPage: true` → renders as HomeTemplate
- If `type: "page"` → renders as PageTemplate with related sections
- 404 if slug not found in menu

## Usage Examples

### Adding a New Menu Item

1. **Add to navigation menu:**
```json
{
  "id": "facilities",
  "title": "Our Facilities", 
  "slug": "facilities",
  "type": "page",
  "showInNavigation": true,
  "showInLandingPage": false,
  "order": 5,
  "description": "Explore our modern facilities"
}
```

2. **Create related sections:**
```json
{
  "id": "facilities-overview",
  "menuItemId": "facilities",
  "type": "custom",
  "title": "School Facilities",
  "showInLandingPage": false,
  "order": 1,
  "enabled": true,
  "content": "<p>Our facilities include...</p>"
}
```

### Adding a New School

1. **Create JSON file:** `/public/data/newschool.json`
2. **Access via URL:** `/newschool`
3. **System automatically:**
   - Loads school-specific data
   - Generates navigation from config
   - Renders appropriate template

### Controlling Landing Page

**Show section on home page:**
```json
{
  "showInLandingPage": true,
  "order": 3
}
```

**Hide section from home page:**
```json
{
  "showInLandingPage": false
}
```

## Section Types

| Type | Description | Content Structure |
|------|-------------|------------------|
| `hero` | Carousel/slider | `{ slides: [], autoPlayInterval: 5000 }` |
| `about` | About section | `{ title, content, highlights, image }` |
| `news` | News/announcements | `{ items: [], filters: [] }` |
| `principal` | Principal message | `{ name, designation, image, message }` |
| `courses` | Course listings | `[{ id, title, description, image }]` |
| `events` | Event listings | `[{ id, title, description, date, image }]` |
| `gallery` | Image gallery | `{ images: [], categories: [] }` |
| `contact` | Contact information | `{ address, phone, email, map }` |
| `custom` | Custom HTML content | `"<div>Custom HTML</div>"` |

## API Endpoints

The system tries to fetch data in this order:
1. **API:** `${API_BASE_URL}/schools/${slug}`
2. **Static JSON:** `/data/${slug}.json`
3. **Fallback:** Mock data from service

## Development Workflow

1. **Modify JSON:** Update `/public/data/schoolname.json`
2. **Test locally:** Access `http://localhost:5173/schoolname`
3. **New sections:** Add to `DynamicSectionRenderer`
4. **New layouts:** Extend `PageTemplate` or create new templates

## Benefits

- ✅ **No code changes** needed for content updates
- ✅ **Multi-school support** out of the box
- ✅ **SEO friendly** with proper routing
- ✅ **Type safe** with TypeScript
- ✅ **Backward compatible** with existing components
- ✅ **Scalable** architecture for growth
- ✅ **Easy deployment** - just update JSON files

## Future Enhancements

- Admin dashboard for JSON editing
- A/B testing for different layouts
- Advanced SEO meta tag management
- Multi-language support
- Form builder for custom sections
- Analytics integration per school