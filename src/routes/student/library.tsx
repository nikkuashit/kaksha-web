import { formatMoney } from '@/lib/format'
import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { BookOpen, Clock, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { libraryService, type BookIssue } from '../../services/api/libraryApi'

export const Route = createFileRoute('/student/library')({
  component: StudentLibrary,
})

function StudentLibrary() {
  const [activeIssues, setActiveIssues] = useState<BookIssue[]>([])
  const [history, setHistory] = useState<BookIssue[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchMyBooks = async () => {
      try {
        const [active, past] = await Promise.all([
          libraryService.getMyIssues({ issue_status: 'active' }),
          libraryService.getMyIssues({ issue_status: 'returned' }),
        ])
        setActiveIssues(active)
        setHistory(past)
      } catch (error) {
        toast.error('Failed to load library records')
      } finally {
        setIsLoading(false)
      }
    }

    fetchMyBooks()
  }, [])

  if (isLoading) {
    return (
      <StudentLayout title="My Library">
        <div>Loading your library records...</div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout title="My Library">
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BookOpen size={20} />
            Currently Borrowed Books ({activeIssues.length})
          </h2>
          {activeIssues.length === 0 ? (
            <p className="text-gray-500">You have no books currently issued.</p>
          ) : (
            <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Book</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Author</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Issued Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fine</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {activeIssues.map((issue) => (
                  <tr key={issue.id} className={issue.is_overdue ? 'bg-red-50' : ''}>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{issue.book_title}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{issue.book_author}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(issue.issued_date).toLocaleDateString(intlLocale())}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(issue.due_date).toLocaleDateString(intlLocale())}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {issue.is_overdue ? (
                        <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 flex items-center gap-1 w-fit">
                          <AlertCircle size={12} />
                          Overdue ({issue.overdue_days} days)
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">On Time</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {issue.fine_amount !== '0.00' && (
                        <span className="text-red-600 font-semibold">{formatMoney(issue.fine_amount)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock size={20} />
            Reading History
          </h2>
          {history.length === 0 ? (
            <p className="text-gray-500">No reading history yet.</p>
          ) : (
            <div className="overflow-x-auto"><table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Book</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Issued</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Returned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {history.slice(0, 10).map((issue) => (
                  <tr key={issue.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{issue.book_title}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(issue.issued_date).toLocaleDateString(intlLocale())}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {issue.returned_date && new Date(issue.returned_date).toLocaleDateString(intlLocale())}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </div>
      </div>
    </StudentLayout>
  )
}
