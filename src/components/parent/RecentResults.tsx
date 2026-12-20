/**
 * RecentResults Component
 * Recent exam results list
 */

import { intlLocale } from '@/lib/locale'
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card'
import { Badge } from '../ui/badge'
import { FileSpreadsheet } from 'lucide-react'
import type { RecentResult } from '@/types/parentDashboard.types'

interface RecentResultsProps {
  results: RecentResult[]
}

export function RecentResults({ results }: RecentResultsProps) {
  const getGradeBadgeVariant = (percentage: number | null) => {
    if (percentage === null) return 'secondary'
    if (percentage >= 90) return 'success'
    if (percentage >= 75) return 'info'
    if (percentage >= 60) return 'warning'
    return 'destructive'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-blue-600" />
          Recent Results
        </CardTitle>
      </CardHeader>
      <CardContent>
        {results.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No recent results available
          </div>
        ) : (
          <div className="space-y-3">
            {results.map((result, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground truncate">
                    {result.exam_name}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {result.subject}
                  </div>
                  {result.date && (
                    <div className="text-xs text-muted-foreground">
                      {new Date(result.date).toLocaleDateString(intlLocale(), {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="text-lg font-bold text-foreground">
                    {result.marks !== null ? result.marks : '-'}/{result.max_marks}
                  </div>
                  {result.percentage !== null && (
                    <Badge variant={getGradeBadgeVariant(result.percentage)}>
                      {result.percentage.toFixed(1)}%
                    </Badge>
                  )}
                  {result.grade && (
                    <span className="text-xs text-muted-foreground">
                      Grade: {result.grade}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
