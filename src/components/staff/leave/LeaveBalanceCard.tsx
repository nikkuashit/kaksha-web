/**
 * LeaveBalanceCard - Displays leave balance by type
 * Shows available, used, pending, and total balance
 */

import { CalendarDays, TrendingUp, TrendingDown, Clock } from 'lucide-react'
import { useMyLeaveBalanceSummary } from '@/hooks/useLeave'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

interface LeaveBalanceCardProps {
  year?: number
}

export function LeaveBalanceCard({ year }: LeaveBalanceCardProps) {
  const { data: summary, isLoading } = useMyLeaveBalanceSummary(year)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Leave Balance</CardTitle>
          <CardDescription>Loading your leave balances...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                <div className="h-2 bg-muted rounded w-full mb-2" />
                <div className="h-3 bg-muted rounded w-1/4" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!summary || summary.balances.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Leave Balance</CardTitle>
          <CardDescription>No leave balances found for {year || 'this year'}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <CalendarDays className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No leave allocations yet</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>Leave Balance</CardTitle>
            <CardDescription>Year {summary.year}</CardDescription>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-green-600">{summary.total_available}</p>
            <p className="text-xs text-muted-foreground">days available</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {summary.balances.map((balance) => {
          const usagePercentage = ((balance.used + balance.pending) / balance.total_available) * 100
          const availablePercentage = (balance.available_balance / balance.total_available) * 100

          return (
            <div key={balance.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: balance.leave_type_color }}
                  />
                  <div>
                    <p className="font-medium">{balance.leave_type_name}</p>
                    <p className="text-xs text-muted-foreground">{balance.leave_type_code}</p>
                  </div>
                </div>
                <Badge variant={balance.available_balance > 0 ? 'default' : 'destructive'}>
                  {balance.available_balance} available
                </Badge>
              </div>

              <Progress value={availablePercentage} className="h-2" />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <CalendarDays className="w-3 h-3 text-muted-foreground" />
                  <span className="text-muted-foreground">Total:</span>
                  <span className="font-medium">{balance.total_available}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingDown className="w-3 h-3 text-red-600" />
                  <span className="text-muted-foreground">Used:</span>
                  <span className="font-medium text-red-600">{balance.used}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-yellow-600" />
                  <span className="text-muted-foreground">Pending:</span>
                  <span className="font-medium text-yellow-600">{balance.pending}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-green-600" />
                  <span className="text-muted-foreground">Opening:</span>
                  <span className="font-medium text-green-600">{balance.opening_balance}</span>
                </div>
              </div>

              {balance.adjustment !== 0 && (
                <p className="text-xs text-muted-foreground">
                  Adjustment: {balance.adjustment > 0 ? '+' : ''}{balance.adjustment} days
                </p>
              )}
            </div>
          )
        })}

        {/* Summary Footer */}
        <div className="pt-4 border-t border-border">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-green-600">{summary.total_available}</p>
              <p className="text-xs text-muted-foreground">Total Available</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">{summary.total_used}</p>
              <p className="text-xs text-muted-foreground">Total Used</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">{summary.total_pending}</p>
              <p className="text-xs text-muted-foreground">Total Pending</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
