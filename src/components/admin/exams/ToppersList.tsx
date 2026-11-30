/**
 * Toppers List Component
 * Displays top 10 students with their performance details
 */

import { Trophy, Medal, Award } from 'lucide-react'

interface Topper {
  student_id: string
  student_name: string
  roll_number: string
  percentage: number
  rank: number
}

interface ToppersListProps {
  toppers: Topper[]
  title?: string
  maxDisplay?: number
}

export function ToppersList({ toppers, title = 'Top Performers', maxDisplay = 10 }: ToppersListProps) {
  const displayToppers = toppers.slice(0, maxDisplay)

  if (displayToppers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">{title}</h3>
        <div className="text-center py-8">
          <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No performance data available</p>
        </div>
      </div>
    )
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-500" />
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />
      case 3:
        return <Medal className="w-6 h-6 text-orange-500" />
      default:
        return <Award className="w-6 h-6 text-blue-500" />
    }
  }

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-100 text-yellow-700 border-yellow-300'
      case 2:
        return 'bg-gray-100 text-gray-700 border-gray-300'
      case 3:
        return 'bg-orange-100 text-orange-700 border-orange-300'
      default:
        return 'bg-blue-100 text-blue-700 border-blue-300'
    }
  }

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-border bg-gradient-to-r from-primary/10 to-purple-500/10">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Top {displayToppers.length} students by performance
        </p>
      </div>

      {/* List */}
      <div className="divide-y divide-border">
        {displayToppers.map((topper, index) => (
          <div
            key={topper.student_id}
            className={`p-4 hover:bg-muted/30 transition-colors ${
              index < 3 ? 'bg-muted/10' : ''
            }`}
          >
            <div className="flex items-center gap-4">
              {/* Rank Badge */}
              <div className="flex-shrink-0">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${getRankBadgeColor(
                    topper.rank
                  )}`}
                >
                  {index < 3 ? (
                    getRankIcon(topper.rank)
                  ) : (
                    <span className="font-bold text-lg">{topper.rank}</span>
                  )}
                </div>
              </div>

              {/* Student Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-foreground truncate">
                    {topper.student_name}
                  </h4>
                  {topper.rank === 1 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-700 rounded-full">
                      Top Scorer
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">Roll No: {topper.roll_number}</p>
              </div>

              {/* Percentage */}
              <div className="flex-shrink-0 text-right">
                <div className="text-2xl font-bold text-primary">
                  {topper.percentage.toFixed(1)}
                  <span className="text-base text-muted-foreground">%</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer - if there are more students */}
      {toppers.length > maxDisplay && (
        <div className="p-4 border-t border-border bg-muted/30 text-center">
          <p className="text-sm text-muted-foreground">
            + {toppers.length - maxDisplay} more students
          </p>
        </div>
      )}
    </div>
  )
}
