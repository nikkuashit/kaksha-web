/**
 * QuickStats Component
 * Summary stats row for child dashboard
 */

import { Card, CardContent } from '../ui/card'
import {
  ClipboardCheck,
  FileSpreadsheet,
  CreditCard,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { formatMoney } from '@/lib/format'

interface QuickStatsProps {
  attendancePercentage: number
  averageGrade: number
  pendingFees: number
  totalDays?: number
  presentDays?: number
}

export function QuickStats({
  attendancePercentage,
  averageGrade,
  pendingFees,
  totalDays,
  presentDays,
}: QuickStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Attendance */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <ClipboardCheck className="w-5 h-5 text-emerald-600" />
            </div>
            {attendancePercentage >= 75 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-500" />
            )}
          </div>
          <div className="text-3xl font-bold text-foreground">
            {Math.round(attendancePercentage)}%
          </div>
          <div className="text-sm text-muted-foreground mt-1">Attendance</div>
          {totalDays !== undefined && presentDays !== undefined && (
            <div className="text-xs text-muted-foreground mt-1">
              {presentDays} / {totalDays} days
            </div>
          )}
        </CardContent>
      </Card>

      {/* Academic Performance */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            </div>
            {averageGrade >= 75 ? (
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            ) : (
              <TrendingDown className="w-5 h-5 text-amber-500" />
            )}
          </div>
          <div className="text-3xl font-bold text-foreground">
            {Math.round(averageGrade)}%
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            Average Grade
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {averageGrade >= 90
              ? 'Excellent'
              : averageGrade >= 75
                ? 'Good'
                : averageGrade >= 60
                  ? 'Satisfactory'
                  : 'Needs Improvement'}
          </div>
        </CardContent>
      </Card>

      {/* Fees */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <CreditCard className="w-5 h-5 text-amber-600" />
            </div>
            {pendingFees === 0 && (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            )}
          </div>
          <div className="text-3xl font-bold text-foreground">
            {pendingFees > 0 ? `${formatMoney(pendingFees)}` : 'Paid'}
          </div>
          <div className="text-sm text-muted-foreground mt-1">Pending Fees</div>
          {pendingFees > 0 && (
            <div className="text-xs text-amber-600 mt-1">Payment due</div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
