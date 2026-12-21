import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { Plus, Edit, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { libraryService, type Book } from '../../../services/api/libraryApi'

export const Route = createFileRoute('/admin/library/books')({
  component: BooksManager,
})

function BooksManager() {
  const { confirm, dialog: confirmDialog } = useConfirm()
  const [books, setBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchBooks = async () => {
    try {
      const response = await libraryService.getBooks({ search })
      setBooks(response.results)
    } catch (error) {
      toast.error('Failed to load books')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBooks()
  }, [search])

  const handleDelete = async (id: string) => {
    if (!(await confirm({
      title: 'Delete this book?',
      description: 'The book will be removed from the library catalogue permanently. This cannot be undone.',
      confirmLabel: 'Delete book',
      destructive: true,
    }))) return
    try {
      await libraryService.deleteBook(id)
      toast.success('Book deleted successfully')
      fetchBooks()
    } catch (error) {
      toast.error('Failed to delete book')
    }
  }

  return (
    <AdminLayout title="Book Catalog">
      {confirmDialog}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <input
            type="text"
            placeholder="Search books..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2 border rounded-lg w-96"
          />
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <Plus size={20} />
            Add Book
          </button>
        </div>

        {isLoading ? (
          <div>Loading books...</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto"><table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Author</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ISBN</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Copies</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Available</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {books.map((book) => (
                  <tr key={book.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{book.title}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{book.author}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{book.isbn}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{book.category_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{book.total_copies}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{book.available_copies}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button className="text-blue-600 hover:text-blue-900 mr-3">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleDelete(book.id)} className="text-red-600 hover:text-red-900">
                        <Trash2 size={18} />
                      </button>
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
