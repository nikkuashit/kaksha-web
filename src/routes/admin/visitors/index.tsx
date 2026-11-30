/**
 * Visitors Dashboard - Today's Visitors Overview
 * Shows visitors currently inside, expected visitors, recent check-ins/outs
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { StatsCard, StatsGrid } from '../../../components/shared'
import {
  Users, UserCheck, UserX, Clock,
  AlertCircle, CheckCircle2, Calendar
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { toast } from 'sonner'
import axios from 'axios'

export const Route = createFileRoute('/admin/visitors/')({
  component: VisitorsDashboard,
})

interface VisitorPass {
  id: string
  pass_number: string
  visitor_name: string
  visitor_phone: string
  purpose_name: string
  purpose_color: string
  host_name: string | null
  check_in_time: string | null
  check_out_time: string | null
  expected_time: string | null
  status: string
  duration_display: string | null
  is_currently_inside: boolean
}

function VisitorsDashboard() {
  const [todayVisitors, setTodayVisitors] = useState<VisitorPass[]>([])
  const [currentlyInside, setCurrentlyInside] = useState<VisitorPass[]>([])
  const [expectedVisitors, setExpectedVisitors] = useState<VisitorPass[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true)
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

      const [todayRes, insideRes, expectedRes] = await Promise.all([
        axios.get(`${baseUrl}/visitors/passes/today/`),
        axios.get(`${baseUrl}/visitors/passes/currently_inside/`),
        axios.get(`${baseUrl}/visitors/passes/expected/`),
      ])

      setTodayVisitors(todayRes.data)
      setCurrentlyInside(insideRes.data)
      setExpectedVisitors(expectedRes.data)
    } catch (error) {
      toast.error('Failed to load dashboard data')
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const totalToday = todayVisitors.length
  const checkedIn = currentlyInside.length
  const checkedOut = todayVisitors.filter(v => v.status === 'checked_out').length
  const expected = expectedVisitors.length

  const formatTime = (datetime: string | null) => {
    if (!datetime) return '-'
    return new Date(datetime).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      checked_in: { variant: 'success', label: 'Inside' },
      checked_out: { variant: 'secondary', label: 'Left' },
      expected: { variant: 'warning', label: 'Expected' },
      denied: { variant: 'destructive', label: 'Denied' },
    }
    const config = variants[status] || { variant: 'default', label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Visitors Dashboard</h1>
          <div className="flex gap-2">
            <Button onClick={fetchDashboardData} variant="outline">
              <Clock className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats */}
        <StatsGrid>
          <StatsCard
            title="Total Today"
            value={totalToday.toString()}
            icon={<Users />}
            trend="neutral"
          />
          <StatsCard
            title="Currently Inside"
            value={checkedIn.toString()}
            icon={<UserCheck />}
            trend="up"
            trendValue={`${checkedIn} active`}
          />
          <StatsCard
            title="Checked Out"
            value={checkedOut.toString()}
            icon={<UserX />}
            trend="neutral"
          />
          <StatsCard
            title="Expected"
            value={expected.toString()}
            icon={<Calendar />}
            trend="neutral"
          />
        </StatsGrid>

        {/* Currently Inside */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-green-600" />
              Currently Inside ({checkedIn})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {currentlyInside.length === 0 ? (
              <p className="text-muted-foreground">No visitors currently inside</p>
            ) : (
              <div className="space-y-2">
                {currentlyInside.map((visitor) => (
                  <div
                    key={visitor.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{visitor.visitor_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {visitor.visitor_phone} • {visitor.purpose_name}
                      </p>
                      {visitor.host_name && (
                        <p className="text-xs text-muted-foreground">
                          Meeting: {visitor.host_name}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono">{visitor.pass_number}</p>
                      <p className="text-xs text-muted-foreground">
                        In: {formatTime(visitor.check_in_time)}
                      </p>
                      <Badge
                        variant="outline"
                        style={{ backgroundColor: visitor.purpose_color + '20' }}
                      >
                        {visitor.purpose_name}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Expected Visitors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              Expected Visitors ({expected})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expectedVisitors.length === 0 ? (
              <p className="text-muted-foreground">No expected visitors</p>
            ) : (
              <div className="space-y-2">
                {expectedVisitors.slice(0, 5).map((visitor) => (
                  <div
                    key={visitor.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{visitor.visitor_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {visitor.visitor_phone} • {visitor.purpose_name}
                      </p>
                      {visitor.host_name && (
                        <p className="text-xs text-muted-foreground">
                          Meeting: {visitor.host_name}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono">{visitor.pass_number}</p>
                      <p className="text-xs text-muted-foreground">
                        Expected: {formatTime(visitor.expected_time)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {todayVisitors.slice(0, 10).map((visitor) => (
                <div
                  key={visitor.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div className="flex-1">
                    <p className="font-medium">{visitor.visitor_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {visitor.purpose_name}
                      {visitor.duration_display && ` • ${visitor.duration_display}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs text-muted-foreground">
                      <p>In: {formatTime(visitor.check_in_time)}</p>
                      <p>Out: {formatTime(visitor.check_out_time)}</p>
                    </div>
                    {getStatusBadge(visitor.status)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
