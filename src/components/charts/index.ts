/**
 * Chart Components using visx
 * Reusable charting components for the application.
 * Exported as lazy wrappers so chart libraries load only when a chart renders.
 */
import { lazyComponent } from '@/lib/lazyComponent'

type Props<T extends (...a: never[]) => unknown> = Parameters<T>[0]

export const DonutChart = lazyComponent<Props<typeof import('./DonutChart').DonutChart>>(
  () => import('./DonutChart').then((m) => ({ default: m.DonutChart })),
)
export const BarChart = lazyComponent<Props<typeof import('./BarChart').BarChart>>(
  () => import('./BarChart').then((m) => ({ default: m.BarChart })),
)
export const LineChart = lazyComponent<Props<typeof import('./LineChart').LineChart>>(
  () => import('./LineChart').then((m) => ({ default: m.LineChart })),
)
export const RadarChart = lazyComponent<Props<typeof import('./RadarChart').RadarChart>>(
  () => import('./RadarChart').then((m) => ({ default: m.RadarChart })),
)
export const GaugeChart = lazyComponent<Props<typeof import('./GaugeChart').GaugeChart>>(
  () => import('./GaugeChart').then((m) => ({ default: m.GaugeChart })),
)

export type { DonutChartData } from './DonutChart'
export type { BarChartData } from './BarChart'
export type { LineChartDataPoint, LineChartSeries } from './LineChart'
export type { RadarChartData } from './RadarChart'
