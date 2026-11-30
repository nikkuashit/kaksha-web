/**
 * Parent Components Index
 */

export { LiveBusTracker, BusStatusCard } from './LiveBusTracker'
export type {
  LiveBusTrackerProps,
  BusStatusCardProps,
  BusRoute,
  BusStop,
  ChildInfo as BusChildInfo,
  BusStatus,
  ChildBoardingStatus,
} from './LiveBusTracker'

export { ParentDashboard, ParentDashboardCompact } from './ParentDashboard'
export type {
  ParentDashboardProps,
  ParentDashboardCompactProps,
  ChildInfo,
  TodayStatus,
  UpcomingEvent,
  Notification,
  AttendanceStatus,
} from './ParentDashboard'

// New Parent Dashboard Components
export { ChildCard } from './ChildCard'
import { lazyComponent } from '@/lib/lazyComponent'

export const AttendanceChart = lazyComponent<React.ComponentProps<typeof import('./AttendanceChart').AttendanceChart>>(
  () => import('./AttendanceChart').then((m) => ({ default: m.AttendanceChart })),
)
export const PerformanceChart = lazyComponent<React.ComponentProps<typeof import('./PerformanceChart').PerformanceChart>>(
  () => import('./PerformanceChart').then((m) => ({ default: m.PerformanceChart })),
)
export { FeeStatusCard } from './FeeStatusCard'
export { RecentResults } from './RecentResults'
export { QuickStats } from './QuickStats'

// Exam Results Components
export { ChildResultsCard } from './ChildResultsCard'
// Heavy visual components are code-split (recharts / leaflet)
export const PerformanceTrendChart = lazyComponent<React.ComponentProps<typeof import('./PerformanceTrendChart').PerformanceTrendChart>>(
  () => import('./PerformanceTrendChart').then((m) => ({ default: m.PerformanceTrendChart })),
)
export { ReportCardDownload } from './ReportCardDownload'

// BMAD UX Bus Tracking Components
export { BusStatusCard as BMADBusStatusCard } from './BusStatusCard'
export { BusRouteProgress } from './BusRouteProgress'
export const LiveBusTrackerMap = lazyComponent<React.ComponentProps<typeof import('./LiveBusTrackerMap').LiveBusTrackerMap>>(
  () => import('./LiveBusTrackerMap').then((m) => ({ default: m.LiveBusTrackerMap })),
)

export type {
  BusStatusData,
  BusStatusType,
  BoardingStatus,
} from './BusStatusCard'

export type {
  RouteStop,
} from './BusRouteProgress'

export type {
  BusLocation,
  BusStop as BusMapStop,
} from './LiveBusTrackerMap'
