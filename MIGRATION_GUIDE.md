# Parent Dashboard Migration Guide

This guide helps you migrate from the existing mock-based parent dashboard to the new API-integrated version.

## Quick Start

### 1. Activate New Dashboard

Replace the old dashboard with the new implementation:

```bash
cd /Users/ashitrai/Development/study/personal/school-website/kaksha-web

# Backup existing dashboard
mv src/routes/parent/index.tsx src/routes/parent/index.old.tsx

# Activate new dashboard
mv src/routes/parent/index.new.tsx src/routes/parent/index.tsx
```

### 2. Test the Implementation

Start the development server:

```bash
npm run dev
```

Navigate to:
- `http://localhost:5173/parent` - Main dashboard
- Click on any child card to view details
- Test all tabs and detail pages

## What Changed?

### Before (Mock Data)
```tsx
// Old implementation used hardcoded mock data
const children = [
  {
    id: 1,
    name: 'Aarav Sharma',
    class: 'Class 10-A',
    // ... more mock fields
  }
]
```

### After (API Integration)
```tsx
// New implementation uses real API hooks
const { children, isLoading, isError } = useParentDashboard()

// Children data comes from backend API
// Type-safe with TypeScript interfaces
```

## New Features

1. **Real-time Data**
   - All data fetched from backend APIs
   - Automatic caching with TanStack Query
   - Loading and error states

2. **Child Detail Pages**
   - `/parent/child/:childId` - Overview with tabs
   - `/parent/child/:childId/attendance` - Full attendance details
   - `/parent/child/:childId/academics` - Academic performance
   - `/parent/child/:childId/fees` - Fee status and payments

3. **Interactive Charts**
   - Monthly attendance trends (visx bar chart)
   - Subject-wise performance (visx bar chart)
   - Responsive and mobile-friendly

4. **Better UX**
   - Loading spinners during data fetch
   - Error messages with helpful information
   - Empty states when no data available
   - Back navigation buttons

## Component Updates

### Using New Components

```tsx
// Import from parent components
import { ChildCard, QuickStats, AttendanceChart } from '@/components/parent'
import { Card, Tabs, Badge, Progress } from '@/components/ui'

// Example: Display child card
<ChildCard
  child={child}
  attendancePercentage={90}
  averageGrade={85}
  pendingFees={0}
/>

// Example: Show quick stats
<QuickStats
  attendancePercentage={attendance.current_month_percentage}
  averageGrade={academics.overall_average}
  pendingFees={fees.pending_amount}
/>
```

## API Hook Usage

### Available Hooks

```tsx
import {
  useParentDashboard,
  useChildDashboard,
  useChildAttendance,
  useChildAcademics,
  useChildFees,
} from '@/hooks/useParentDashboard'

// Get list of children
const { children, isLoading, isError } = useParentDashboard()

// Get child overview
const { data } = useChildDashboard(childId)

// Get child attendance (with optional filters)
const { data } = useChildAttendance(childId, {
  academic_year: '2024-2025',
  month: 3
})

// Get child academics (with optional filters)
const { data } = useChildAcademics(childId, {
  academic_year: '2024-2025',
  exam_type: 'unit_test'
})

// Get child fees
const { data } = useChildFees(childId, {
  academic_year: '2024-2025'
})
```

## Breaking Changes

### Removed Components
- Old child selector UI (replaced with ChildCard grid)
- Mock data structures
- Hardcoded activity feed

### Data Structure Changes

**Old Format:**
```tsx
{
  id: 1,
  name: 'Aarav',
  class: 'Class 10-A',
  rollNo: '001'
}
```

**New Format (from API):**
```tsx
{
  id: "123e4567-e89b-12d3-a456-426614174000",
  name: "Aarav Sharma",
  admission_number: "ADM001",
  section: "A",
  grade: "10",
  photo_url: "https://...",
  status: "active"
}
```

## Styling Consistency

All new components use the existing design system:

- **Colors**: Tailwind CSS classes from theme
- **Typography**: Consistent font sizes and weights
- **Spacing**: Standard padding/margin scale
- **Shadows**: Subtle shadows for cards
- **Borders**: `border-border` color variable

## Error Handling

### API Errors

The new implementation handles errors gracefully:

```tsx
if (isError) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <AlertCircle className="w-5 h-5 text-red-600" />
      <h3>Error loading data</h3>
      <p>{error.message}</p>
    </div>
  )
}
```

### Common Issues

1. **401 Unauthorized**: User not logged in or token expired
   - Solution: Redirect to login page

2. **403 Forbidden**: User doesn't have parent role
   - Solution: Check role permissions in AuthContext

3. **404 Not Found**: Child not found
   - Solution: Show helpful message, link back to dashboard

4. **Network Error**: Backend not reachable
   - Solution: Show retry button, check API_BASE_URL

## Performance Considerations

### Data Caching

TanStack Query automatically caches data:

```tsx
// Data cached for 5 minutes
useMyChildren() // staleTime: 5 * 60 * 1000

// Data cached for 2 minutes
useChildAttendance() // staleTime: 2 * 60 * 1000
```

### Optimizations

1. **Prefetching**: Prefetch child data on hover
2. **Pagination**: Add pagination for large result sets
3. **Lazy Loading**: Load charts only when visible
4. **Image Optimization**: Use proper image formats and sizes

## Testing Checklist

- [ ] Parent login works correctly
- [ ] Children list displays all enrolled children
- [ ] Child cards show correct data
- [ ] Clicking child card navigates to detail page
- [ ] All tabs work in child detail page
- [ ] Attendance chart renders correctly
- [ ] Academics chart renders correctly
- [ ] Fee status shows correct amounts
- [ ] Back navigation works
- [ ] Loading states appear during data fetch
- [ ] Error states show helpful messages
- [ ] Mobile responsive design works
- [ ] Empty states appear when no data

## Rollback Plan

If issues occur, rollback is easy:

```bash
# Restore old dashboard
mv src/routes/parent/index.tsx src/routes/parent/index.new.tsx
mv src/routes/parent/index.old.tsx src/routes/parent/index.tsx

# Remove new detail pages (optional)
rm src/routes/parent/child.$childId.tsx
rm src/routes/parent/child.$childId.attendance.tsx
rm src/routes/parent/child.$childId.academics.tsx
rm src/routes/parent/child.$childId.fees.tsx
```

## Support

For issues or questions:

1. Check browser console for errors
2. Verify API responses in Network tab
3. Check TanStack Query DevTools for cache state
4. Review PARENT_DASHBOARD_IMPLEMENTATION.md for details

## Future Enhancements

Consider adding:

- [ ] Export reports as PDF
- [ ] Email notifications for low attendance
- [ ] Comparison charts between siblings
- [ ] Academic year selector
- [ ] Print-friendly layouts
- [ ] Download receipt functionality
- [ ] Real payment gateway integration
- [ ] Push notifications via PWA
