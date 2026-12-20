import { formatMoney } from '@/lib/format'
import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { BookOpen, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { getChildLibraryIssues } from '../../services/api/parentDashboardApi'
import type { BookIssue } from '../../services/api/libraryApi'

export const Route = createFileRoute('/parent/child/$childId/library')({
  component: ChildLibrary,
})

function ChildLibrary() {
  const { childId } = Route.useParams()
  const [activeIssues, setActiveIssues] = useState<BookIssue[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchChildBooks = async () => {
      try {
        const response = await getChildLibraryIssues(childId)
        setActiveIssues(response.results)
      } catch (error) {
        toast.error('Failed to load library records')
      } finally {
        setIsLoading(false)
      }
    }

    fetchChildBooks()
  }, [childId])

  if (isLoading) {
    return (
      <ParentLayout>
        <div>Loading library records...</div>
      </ParentLayout>
    )
  }

  return (
    <ParentLayout>
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <BookOpen size={20} />
            Currently Borrowed Books ({activeIssues.length})
          </h2>
          {activeIssues.length === 0 ? (
            <p className="text-gray-500">Your child has no books currently issued.</p>
          ) : (
            <div className="space-y-4">
              {activeIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-4 rounded-lg border ${issue.is_overdue ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-gray-900">{issue.book_title}</h3>
                      <p className="text-sm text-gray-600">by {issue.book_author}</p>
                      <p className="text-xs text-gray-500 mt-1">Accession: {issue.accession_number}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm">
                        <span className="text-gray-600">Due:</span>{' '}
                        <span className="font-semibold">{new Date(issue.due_date).toLocaleDateString(intlLocale())}</span>
                      </div>
                      {issue.is_overdue && (
                        <div className="mt-2">
                          <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 flex items-center gap-1 w-fit ml-auto">
                            <AlertCircle size={12} />
                            Overdue: {issue.overdue_days} days
                          </span>
                          {issue.fine_amount !== '0.00' && (
                            <p className="text-sm text-red-600 font-semibold mt-1">Fine: {formatMoney(issue.fine_amount)}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t text-xs text-gray-500">
                    Issued on: {new Date(issue.issued_date).toLocaleDateString(intlLocale())}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {activeIssues.some((issue) => issue.is_overdue) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="text-yellow-600 mt-0.5" size={20} />
              <div>
                <h3 className="font-semibold text-yellow-900">Attention Required</h3>
                <p className="text-sm text-yellow-800 mt-1">
                  Some books are overdue. Please ensure they are returned to avoid additional fines.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </ParentLayout>
  )
}
