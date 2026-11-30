# Parent Dashboard Component Reference

Quick reference guide for all parent dashboard components.

## UI Components (shadcn/ui)

### Card

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    Content goes here
  </CardContent>
  <CardFooter>
    Footer content
  </CardFooter>
</Card>
```

### Tabs

```tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content 1</TabsContent>
  <TabsContent value="tab2">Content 2</TabsContent>
</Tabs>
```

### Badge

```tsx
import { Badge } from '@/components/ui/badge'

<Badge variant="default">Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="destructive">Destructive</Badge>
<Badge variant="outline">Outline</Badge>
<Badge variant="success">Success</Badge>
<Badge variant="warning">Warning</Badge>
<Badge variant="info">Info</Badge>
```

### Progress

```tsx
import { Progress } from '@/components/ui/progress'

<Progress value={75} />  // 75% progress
<Progress value={50} className="h-2" />  // Thin progress bar
```

## Parent Dashboard Components

### ChildCard

Display child information card with quick stats.

```tsx
import { ChildCard } from '@/components/parent'
import type { ChildInfo } from '@/types/parentDashboard.types'

<ChildCard
  child={child}                      // ChildInfo object (required)
  attendancePercentage={92}          // number (optional)
  averageGrade={85}                  // number (optional)
  pendingFees={5000}                 // number (optional)
/>
```

**Props:**
- `child`: ChildInfo - Child data from API
- `attendancePercentage?`: number - Attendance percentage (0-100)
- `averageGrade?`: number - Average grade percentage (0-100)
- `pendingFees?`: number - Pending fee amount

**Features:**
- Clickable card navigates to child detail page
- Shows initials if no photo
- Color-coded attendance indicator
- Status badge (active/inactive)

### AttendanceChart

Monthly attendance trend visualization.

```tsx
import { AttendanceChart } from '@/components/parent'
import type { MonthlyTrend } from '@/types/parentDashboard.types'

<AttendanceChart
  data={monthlyTrend}                // MonthlyTrend[] (required)
  width={800}                        // number (optional, default: 500)
  height={300}                       // number (optional, default: 300)
/>
```

**Props:**
- `data`: MonthlyTrend[] - Array of monthly attendance data
- `width?`: number - Chart width in pixels
- `height?`: number - Chart height in pixels

**Features:**
- Color-coded bars (green: ≥90%, blue: ≥75%, amber: ≥60%, red: <60%)
- Interactive tooltips on hover
- Month names on x-axis
- Percentage on y-axis

**MonthlyTrend Type:**
```tsx
interface MonthlyTrend {
  month: number           // 1-12
  total: number          // Total days
  present: number        // Days present
  absent: number         // Days absent
  percentage: number     // Attendance percentage
}
```

### PerformanceChart

Subject-wise academic performance chart.

```tsx
import { PerformanceChart } from '@/components/parent'
import type { SubjectPerformance } from '@/types/parentDashboard.types'

<PerformanceChart
  data={subjectPerformance}          // SubjectPerformance[] (required)
  width={800}                        // number (optional, default: 500)
  height={300}                       // number (optional, default: 300)
/>
```

**Props:**
- `data`: SubjectPerformance[] - Array of subject performance data
- `width?`: number - Chart width in pixels
- `height?`: number - Chart height in pixels

**Features:**
- Color-coded bars based on average score
- Value labels above bars
- Angled x-axis labels for readability
- Grid lines for easy reading

**SubjectPerformance Type:**
```tsx
interface SubjectPerformance {
  subject_id: string
  subject_name: string
  average: number         // Average score
  highest: number        // Highest score
  lowest: number         // Lowest score
  exams_taken: number    // Number of exams
}
```

### FeeStatusCard

Fee summary with progress visualization.

```tsx
import { FeeStatusCard } from '@/components/parent'
import type { FeeSummary } from '@/types/parentDashboard.types'

<FeeStatusCard
  summary={feeSummary}               // FeeSummary (required)
/>
```

**Props:**
- `summary`: FeeSummary - Fee summary data

**Features:**
- Progress bar showing payment completion
- Three-column breakdown (Total, Paid, Pending)
- Status badge (Paid/Pending)
- Color-coded sections

**FeeSummary Type:**
```tsx
interface FeeSummary {
  total_fees: number           // Total fee amount
  total_paid: number          // Amount paid
  total_pending: number       // Amount pending
  payment_percentage: number  // Payment progress (0-100)
}
```

### RecentResults

List of recent exam results.

```tsx
import { RecentResults } from '@/components/parent'
import type { RecentResult } from '@/types/parentDashboard.types'

<RecentResults
  results={recentResults}            // RecentResult[] (required)
/>
```

**Props:**
- `results`: RecentResult[] - Array of recent exam results

**Features:**
- Formatted exam names and subjects
- Marks and percentage display
- Grade badges color-coded by performance
- Date formatting

**RecentResult Type:**
```tsx
interface RecentResult {
  exam_name: string
  subject: string
  marks: number | null
  max_marks: number
  percentage: number | null
  grade: string | null
  date: string | null
}
```

### QuickStats

Summary statistics row with three cards.

```tsx
import { QuickStats } from '@/components/parent'

<QuickStats
  attendancePercentage={92}          // number (required)
  averageGrade={85}                  // number (required)
  pendingFees={5000}                 // number (required)
  totalDays={100}                    // number (optional)
  presentDays={92}                   // number (optional)
/>
```

**Props:**
- `attendancePercentage`: number - Attendance percentage (0-100)
- `averageGrade`: number - Average grade percentage (0-100)
- `pendingFees`: number - Pending fee amount
- `totalDays?`: number - Total school days
- `presentDays?`: number - Days present

**Features:**
- Three cards in responsive grid
- Icon indicators for each metric
- Status indicators (checkmarks, alerts)
- Performance descriptions

## Hooks Reference

### useParentDashboard

Get list of parent's children.

```tsx
import { useParentDashboard } from '@/hooks/useParentDashboard'

const {
  children,        // ChildInfo[]
  childrenCount,   // number
  isLoading,       // boolean
  isError,         // boolean
  error,           // Error | null
  refetch          // () => void
} = useParentDashboard()
```

### useChildDashboard

Get comprehensive dashboard data for a child.

```tsx
import { useChildDashboard } from '@/hooks/useParentDashboard'

const {
  data,           // ChildDashboardResponse | undefined
  isLoading,      // boolean
  isError,        // boolean
  error           // Error | null
} = useChildDashboard(childId)

// data structure:
{
  student: {
    id, name, admission_number, section, grade, photo_url
  },
  attendance: {
    current_month_percentage, present_days, total_days
  },
  academics: {
    overall_average, recent_results: []
  },
  fees: {
    pending_amount
  }
}
```

### useChildAttendance

Get detailed attendance data.

```tsx
import { useChildAttendance } from '@/hooks/useParentDashboard'

const { data, isLoading, isError } = useChildAttendance(
  childId,
  {
    academic_year: '2024-2025',  // optional
    month: 3                      // optional (1-12)
  }
)

// data structure:
{
  student_id,
  student_name,
  summary: {
    total_days, present, absent, late, excused, attendance_percentage
  },
  monthly_trend: MonthlyTrend[],
  recent_absences: RecentAbsence[]
}
```

### useChildAcademics

Get academic performance data.

```tsx
import { useChildAcademics } from '@/hooks/useParentDashboard'

const { data, isLoading, isError } = useChildAcademics(
  childId,
  {
    academic_year: '2024-2025',    // optional
    exam_type: 'unit_test'         // optional
  }
)

// data structure:
{
  student_id,
  student_name,
  overall: {
    average_percentage, highest_percentage, lowest_percentage, total_exams
  },
  subject_performance: SubjectPerformance[],
  exam_results: ExamResult[],
  grade_distribution: GradeDistribution[]
}
```

### useChildFees

Get fee status and payment history.

```tsx
import { useChildFees } from '@/hooks/useParentDashboard'

const { data, isLoading, isError } = useChildFees(
  childId,
  {
    academic_year: '2024-2025'  // optional
  }
)

// data structure:
{
  student_id,
  student_name,
  summary: FeeSummary,
  fee_breakdown: FeeBreakdown[],
  recent_payments: RecentPayment[],
  message?: string
}
```

## Common Patterns

### Loading State

```tsx
if (isLoading) {
  return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
    </div>
  )
}
```

### Error State

```tsx
if (isError) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
      <div>
        <h3 className="font-medium text-red-900">Error loading data</h3>
        <p className="text-sm text-red-700 mt-1">
          {error instanceof Error ? error.message : 'Failed to load data'}
        </p>
      </div>
    </div>
  )
}
```

### Empty State

```tsx
{items.length === 0 ? (
  <div className="text-center py-8 text-muted-foreground">
    No data available
  </div>
) : (
  // Render items
)}
```

## Color Coding System

### Performance Colors

- **≥ 90%**: Green/Emerald (`bg-emerald-500`, `text-emerald-600`)
- **75-89%**: Blue (`bg-blue-500`, `text-blue-600`)
- **60-74%**: Amber/Yellow (`bg-amber-500`, `text-amber-600`)
- **< 60%**: Red (`bg-red-500`, `text-red-600`)

### Status Colors

- **Success/Paid**: Green (`variant="success"`)
- **Warning/Pending**: Amber (`variant="warning"`)
- **Error/Overdue**: Red (`variant="destructive"`)
- **Info**: Blue (`variant="info"`)

## Best Practices

1. **Always handle loading and error states**
2. **Use TypeScript types from parentDashboard.types**
3. **Format currency with toLocaleString()**
4. **Format dates with Intl.DateTimeFormat or date-fns**
5. **Use semantic HTML elements**
6. **Add ARIA labels for accessibility**
7. **Make components responsive**
8. **Use consistent spacing (Tailwind classes)**
9. **Test with real API data**
10. **Handle null/undefined values gracefully**
