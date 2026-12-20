/**
 * ChildCard Component
 * Card showing child photo, name, grade, section with quick stats
 */

import { Link } from '@tanstack/react-router'
import { Card, CardContent } from '../ui/card'
import { Badge } from '../ui/badge'
import { GraduationCap, TrendingUp, AlertCircle } from 'lucide-react'
import type { ChildInfo } from '@/types/parentDashboard.types'
import { formatMoney } from '@/lib/format'

interface ChildCardProps {
  child: ChildInfo
  attendancePercentage?: number
  averageGrade?: number
  pendingFees?: number
}

export function ChildCard({
  child,
  attendancePercentage,
  averageGrade,
  pendingFees,
}: ChildCardProps) {
  const initials = child.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()

  return (
    <Link to="/parent/child/$childId" params={{ childId: child.id }}>
      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            {/* Child Photo/Avatar */}
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
              {child.photo_url ? (
                <img
                  src={child.photo_url}
                  alt={child.name}
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-white">{initials}</span>
              )}
            </div>

            {/* Child Info */}
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-foreground truncate">
                {child.name}
              </h3>
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <GraduationCap className="w-4 h-4" />
                <span>
                  {child.grade || 'N/A'}
                  {child.section ? `-${child.section}` : ''}
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Adm. No: {child.admission_number}
              </div>

              {/* Status Badge */}
              <div className="mt-2">
                <Badge
                  variant={child.status === 'active' ? 'success' : 'secondary'}
                >
                  {child.status}
                </Badge>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="flex flex-col gap-2 items-end">
              {attendancePercentage !== undefined && (
                <div className="text-right">
                  <div className="flex items-center gap-1">
                    {attendancePercentage >= 75 ? (
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                    )}
                    <span className="text-lg font-bold text-foreground">
                      {Math.round(attendancePercentage)}%
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">Attendance</div>
                </div>
              )}

              {averageGrade !== undefined && (
                <div className="text-right">
                  <div className="text-lg font-bold text-foreground">
                    {Math.round(averageGrade)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Average</div>
                </div>
              )}

              {pendingFees !== undefined && pendingFees > 0 && (
                <Badge variant="warning">
                  {formatMoney(pendingFees)} due
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
