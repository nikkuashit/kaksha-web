import { lazyComponent } from '@/lib/lazyComponent'

// Recharts is heavy: load it only when a chart is rendered.
export const ExamComparisonChart = lazyComponent<React.ComponentProps<typeof import('./ExamComparisonChart').ExamComparisonChart>>(
  () => import('./ExamComparisonChart').then((m) => ({ default: m.ExamComparisonChart })),
)
export const GradeDistributionChart = lazyComponent<React.ComponentProps<typeof import('./GradeDistributionChart').GradeDistributionChart>>(
  () => import('./GradeDistributionChart').then((m) => ({ default: m.GradeDistributionChart })),
)
