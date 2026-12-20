/**
 * FeeStatusCard Component
 * Fee summary with progress bar
 */

import { Card, CardHeader, CardTitle, CardContent } from '../ui/card'
import { Progress } from '../ui/progress'
import { Badge } from '../ui/badge'
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react'
import type { FeeSummary } from '@/types/parentDashboard.types'
import { formatMoney } from '@/lib/format'

interface FeeStatusCardProps {
  summary: FeeSummary
}

export function FeeStatusCard({ summary }: FeeStatusCardProps) {
  const isPaid = summary.total_pending === 0

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-600" />
            Fee Status
          </CardTitle>
          {isPaid ? (
            <Badge variant="success">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Paid
            </Badge>
          ) : (
            <Badge variant="warning">
              <AlertCircle className="w-3 h-3 mr-1" />
              Pending
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Payment Progress</span>
            <span className="font-medium">
              {summary.payment_percentage.toFixed(1)}%
            </span>
          </div>
          <Progress
            value={summary.payment_percentage}
            className="h-2"
          />
        </div>

        {/* Fee Breakdown */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <div className="text-xs text-muted-foreground mb-1">Total Fees</div>
            <div className="text-lg font-bold text-foreground">
              {formatMoney(summary.total_fees)}
            </div>
          </div>
          <div className="text-center p-3 bg-emerald-50 rounded-lg">
            <div className="text-xs text-muted-foreground mb-1">Paid</div>
            <div className="text-lg font-bold text-emerald-600">
              {formatMoney(summary.total_paid)}
            </div>
          </div>
          <div className="text-center p-3 bg-amber-50 rounded-lg">
            <div className="text-xs text-muted-foreground mb-1">Pending</div>
            <div className="text-lg font-bold text-amber-600">
              {formatMoney(summary.total_pending)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
