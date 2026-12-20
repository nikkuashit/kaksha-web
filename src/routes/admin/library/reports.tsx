import { formatMoney } from '@/lib/format'
import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { FileText, TrendingUp, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { libraryService } from '../../../services/api/libraryApi'

export const Route = createFileRoute('/admin/library/reports')({
  component: LibraryReports,
})

function LibraryReports() {
  const [circulationReport, setCirculationReport] = useState<any>(null)
  const [popularBooks, setPopularBooks] = useState<any[]>([])
  const [overdueList, setOverdueList] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const [circulation, popular, overdue] = await Promise.all([
          libraryService.getCirculationReport({ days: 30 }),
          libraryService.getPopularBooks({ limit: 10 }),
          libraryService.getOverdueList(),
        ])
        setCirculationReport(circulation)
        setPopularBooks(popular)
        setOverdueList(overdue)
      } catch (error) {
        toast.error('Failed to load reports')
      } finally {
        setIsLoading(false)
      }
    }

    fetchReports()
  }, [])

  if (isLoading) {
    return (
      <AdminLayout title="Library Reports">
        <div>Loading reports...</div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="Library Reports">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp className="text-blue-600" size={24} />
              <h3 className="text-lg font-semibold">Circulation (30 Days)</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Issues:</span>
                <span className="font-semibold">{circulationReport?.total_issues || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Returns:</span>
                <span className="font-semibold">{circulationReport?.total_returns || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Active Issues:</span>
                <span className="font-semibold">{circulationReport?.active_issues || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText size={20} />
            Most Popular Books
          </h3>
          <table className="min-w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Title</th>
                <th className="text-left py-2">Author</th>
                <th className="text-right py-2">Times Issued</th>
                <th className="text-right py-2">Available</th>
              </tr>
            </thead>
            <tbody>
              {popularBooks.map((book, idx) => (
                <tr key={idx} className="border-b">
                  <td className="py-2">{book.title}</td>
                  <td className="py-2 text-gray-600">{book.author}</td>
                  <td className="py-2 text-right font-semibold">{book.issue_count}</td>
                  <td className="py-2 text-right">{book.available_copies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-red-600">
            <AlertCircle size={20} />
            Overdue Books ({overdueList.length})
          </h3>
          <table className="min-w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Book</th>
                <th className="text-left py-2">Borrower</th>
                <th className="text-left py-2">Due Date</th>
                <th className="text-right py-2">Days Overdue</th>
                <th className="text-right py-2">Fine</th>
              </tr>
            </thead>
            <tbody>
              {overdueList.map((issue) => (
                <tr key={issue.id} className="border-b">
                  <td className="py-2">{issue.book_title}</td>
                  <td className="py-2 text-gray-600">
                    {issue.borrower_details.first_name} {issue.borrower_details.last_name}
                  </td>
                  <td className="py-2">{new Date(issue.due_date).toLocaleDateString(intlLocale())}</td>
                  <td className="py-2 text-right font-semibold text-red-600">{issue.overdue_days}</td>
                  <td className="py-2 text-right">{formatMoney(issue.fine_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
