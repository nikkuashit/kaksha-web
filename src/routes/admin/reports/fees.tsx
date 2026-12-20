import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { useState, useMemo } from 'react'
import {
  useFeeCollectionSummary,
  usePendingFeesReport,
  useDefaultersList,
  useExportReport,
} from '@/hooks/useReports'
import { FeeReportFilters, ReportFormat } from '@/types/reports.types'
import { DonutChart } from '@/components/charts'
import type { DonutChartData } from '@/components/charts/DonutChart'
import {
  Download,
  Filter,
  Loader2,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/admin/reports/fees')({
  component: FeeReportsPage,
})

function FeeReportsPage() {
  const [filters, setFilters] = useState<FeeReportFilters>({})
  const [showFilters, setShowFilters] = useState(false)

  const { data: collectionSummary, isLoading: isLoadingCollection } = useFeeCollectionSummary(filters)
  const { data: pendingFees, isLoading: isLoadingPending } = usePendingFeesReport(filters)
  const { data: defaulters, isLoading: isLoadingDefaulters } = useDefaultersList(filters)
  const exportMutation = useExportReport()

  const handleExport = async (format: ReportFormat) => {
    try {
      const result = await exportMutation.mutateAsync({
        report_type: 'fee',
        format,
        filters,
      })

      const link = document.createElement('a')
      link.href = result.file_url
      link.download = result.file_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast.success(`Report exported successfully as ${format.toUpperCase()}`)
    } catch (err) {
      toast.error('Failed to export report')
      console.error('Export error:', err)
    }
  }

  // Prepare donut chart data for collection distribution
  const collectionDistributionData: DonutChartData[] = useMemo(() => {
    if (!collectionSummary) {return []}

    return [
      { label: 'Collected', value: collectionSummary.total_collected, color: '#22c55e' },
      { label: 'Pending', value: collectionSummary.total_pending, color: '#f59e0b' },
      { label: 'Overdue', value: collectionSummary.total_overdue, color: '#ef4444' },
    ]
  }, [collectionSummary])

  // Prepare payment methods chart data
  const paymentMethodsData: DonutChartData[] = useMemo(() => {
    if (!collectionSummary?.payment_methods_breakdown) {return []}

    const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b']
    return collectionSummary.payment_methods_breakdown.map((method, index) => ({
      label: method.method,
      value: method.amount,
      color: colors[index % colors.length],
    }))
  }, [collectionSummary])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(intlLocale(), {
      style: 'currency',
      currency: 'INR',
    }).format(amount)
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-2">Fee Reports</h2>
            <p className="text-muted-foreground">
              View fee collection summary, pending fees, payment history, and defaulters list
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-gray-50"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <div className="relative group">
              <button
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                disabled={exportMutation.isPending}
              >
                {exportMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Export
              </button>
              <div className="absolute right-0 mt-2 w-40 bg-white border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={() => handleExport('pdf')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 first:rounded-t-lg"
                >
                  Export as PDF
                </button>
                <button
                  onClick={() => handleExport('excel')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50"
                >
                  Export as Excel
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 last:rounded-b-lg"
                >
                  Export as CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Collection Summary Cards */}
        {isLoadingCollection ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : collectionSummary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground mb-1">
                {formatCurrency(collectionSummary.total_expected)}
              </p>
              <p className="text-sm text-muted-foreground">Total Expected</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground mb-1">
                {formatCurrency(collectionSummary.total_collected)}
              </p>
              <p className="text-sm text-muted-foreground">Collected</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground mb-1">
                {formatCurrency(collectionSummary.total_pending)}
              </p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>

            <div className="bg-white rounded-lg border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground mb-1">
                {collectionSummary.collection_percentage.toFixed(1)}%
              </p>
              <p className="text-sm text-muted-foreground">Collection Rate</p>
            </div>
          </div>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Collection Distribution Chart */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Collection Distribution</h3>
            {isLoadingCollection ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : collectionDistributionData.length > 0 ? (
              <DonutChart
                data={collectionDistributionData}
                width={500}
                height={300}
                showLegend
                showLabels
                formatValue={formatCurrency}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>

          {/* Payment Methods Chart */}
          <div className="bg-white rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold mb-4">Payment Methods Breakdown</h3>
            {isLoadingCollection ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : paymentMethodsData.length > 0 ? (
              <DonutChart
                data={paymentMethodsData}
                width={500}
                height={300}
                showLegend
                showLabels
                formatValue={formatCurrency}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Grade-wise Collection */}
        {collectionSummary?.grade_wise_breakdown && collectionSummary.grade_wise_breakdown.length > 0 && (
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="p-6 border-b border-border">
              <h3 className="text-lg font-semibold">Grade-wise Fee Collection</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Students
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expected
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Collected
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pending
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {collectionSummary.grade_wise_breakdown.map((grade) => (
                    <tr key={grade.grade_name} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {grade.grade_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {grade.total_students}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatCurrency(grade.total_expected)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">
                        {formatCurrency(grade.collected)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-yellow-600">
                        {formatCurrency(grade.pending)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full"
                              style={{ width: `${grade.percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-900 min-w-[3rem]">
                            {grade.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Defaulters List */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          <div className="p-6 border-b border-border flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <h3 className="text-lg font-semibold">Fee Defaulters</h3>
            {defaulters && (
              <span className="ml-auto text-sm text-muted-foreground">
                {defaulters.total_defaulters} students
              </span>
            )}
          </div>

          {isLoadingDefaulters ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : defaulters && defaulters.defaulters.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Class
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Parent
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Overdue Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Days Overdue
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {defaulters.defaulters.map((defaulter) => (
                    <tr key={defaulter.student_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{defaulter.student_name}</div>
                        <div className="text-xs text-gray-500">{defaulter.admission_number}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {defaulter.class_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{defaulter.parent_name}</div>
                        <div className="text-xs text-gray-500">{defaulter.parent_contact || 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                        {formatCurrency(defaulter.total_overdue)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                          {defaulter.oldest_overdue_days} days
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-muted-foreground">
              No fee defaulters
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
