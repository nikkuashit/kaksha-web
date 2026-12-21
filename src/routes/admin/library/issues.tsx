import { formatMoney } from '@/lib/format'
import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { BookOpen, BookX, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { libraryService, type BookIssue } from '../../../services/api/libraryApi'

export const Route = createFileRoute('/admin/library/issues')({
  component: IssuesManager,
})

function IssuesManager() {
  const { confirm, dialog: confirmDialog } = useConfirm()
  const [issues, setIssues] = useState<BookIssue[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<'active' | 'returned' | 'all'>('active')

  const fetchIssues = async () => {
    try {
      const params = filter === 'all' ? {} : { issue_status: filter }
      const response = await libraryService.getIssues(params)
      setIssues(response.results)
    } catch (error) {
      toast.error('Failed to load issues')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchIssues()
  }, [filter])

  const handleReturn = async (id: string) => {
    if (!(await confirm({
      title: 'Mark this book as returned?',
      description: 'The book will be marked as returned and available for issue again. Any fine will be calculated from today.',
      confirmLabel: 'Mark returned',
    }))) return
    try {
      await libraryService.returnBook(id)
      toast.success('Book returned successfully')
      fetchIssues()
    } catch (error) {
      toast.error('Failed to return book')
    }
  }

  return (
    <AdminLayout title="Book Issues & Returns">
      {confirmDialog}
      <div className="space-y-6">
        <div className="flex gap-4">
          <button
            onClick={() => setFilter('active')}
            className={`px-4 py-2 rounded-lg ${filter === 'active' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
          >
            Active Issues
          </button>
          <button
            onClick={() => setFilter('returned')}
            className={`px-4 py-2 rounded-lg ${filter === 'returned' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
          >
            Returned
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
          >
            All Issues
          </button>
        </div>

        {isLoading ? (
          <div>Loading issues...</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Book</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Borrower</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Issued Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fine</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {issues.map((issue) => (
                  <tr key={issue.id} className={issue.is_overdue ? 'bg-red-50' : ''}>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div>{issue.book_title}</div>
                      <div className="text-xs text-gray-500">{issue.accession_number}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {issue.borrower_details.first_name} {issue.borrower_details.last_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(issue.issued_date).toLocaleDateString(intlLocale())}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(issue.due_date).toLocaleDateString(intlLocale())}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {issue.returned_date ? (
                        <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">Returned</span>
                      ) : issue.is_overdue ? (
                        <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 flex items-center gap-1">
                          <AlertCircle size={12} />
                          Overdue ({issue.overdue_days}d)
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">Active</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {issue.fine_amount !== '0.00' && (
                        <span className={issue.fine_paid ? 'text-green-600' : 'text-red-600'}>
                          {formatMoney(issue.fine_amount)} {issue.fine_paid && '(Paid)'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {!issue.returned_date && (
                        <button
                          onClick={() => handleReturn(issue.id)}
                          className="text-blue-600 hover:text-blue-900 flex items-center gap-1 ml-auto"
                        >
                          <BookX size={18} />
                          Return
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
