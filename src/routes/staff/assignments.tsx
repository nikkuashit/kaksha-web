/**
 * Staff Assignments Page
 * Create and manage assignments for classes
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  BookOpen,
  Plus,
  Search,
  Calendar,
  Clock,
  Users,
  FileText,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react'

export const Route = createFileRoute('/staff/assignments')({
  component: StaffAssignments,
})

interface Assignment {
  id: number
  title: string
  class: string
  subject: string
  dueDate: string
  totalMarks: number
  status: 'active' | 'expired' | 'draft'
  submissionsCount: number
  totalStudents: number
  createdAt: string
}

function StaffAssignments() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired' | 'draft'>('all')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null)

  // Mock data
  const assignments: Assignment[] = [
    {
      id: 1,
      title: 'Linear Equations Practice Set',
      class: 'Class 10-A',
      subject: 'Mathematics',
      dueDate: '2024-03-20',
      totalMarks: 20,
      status: 'active',
      submissionsCount: 28,
      totalStudents: 35,
      createdAt: '2024-03-10',
    },
    {
      id: 2,
      title: 'Quadratic Equations Worksheet',
      class: 'Class 10-B',
      subject: 'Mathematics',
      dueDate: '2024-03-22',
      totalMarks: 25,
      status: 'active',
      submissionsCount: 15,
      totalStudents: 34,
      createdAt: '2024-03-12',
    },
    {
      id: 3,
      title: 'Trigonometry Chapter Review',
      class: 'Class 11-A',
      subject: 'Mathematics',
      dueDate: '2024-03-18',
      totalMarks: 30,
      status: 'expired',
      submissionsCount: 26,
      totalStudents: 28,
      createdAt: '2024-03-05',
    },
    {
      id: 4,
      title: 'Algebra Basics Test',
      class: 'Class 9-B',
      subject: 'Mathematics',
      dueDate: '2024-03-25',
      totalMarks: 15,
      status: 'active',
      submissionsCount: 10,
      totalStudents: 32,
      createdAt: '2024-03-14',
    },
    {
      id: 5,
      title: 'Geometry Problems',
      class: 'Class 8-C',
      subject: 'Mathematics',
      dueDate: '2024-03-28',
      totalMarks: 20,
      status: 'draft',
      submissionsCount: 0,
      totalStudents: 38,
      createdAt: '2024-03-15',
    },
  ]

  const filteredAssignments = assignments.filter((assignment) => {
    const matchesSearch =
      assignment.title.toLowerCase().includes(search.toLowerCase()) ||
      assignment.class.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || assignment.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: assignments.length,
    active: assignments.filter((a) => a.status === 'active').length,
    expired: assignments.filter((a) => a.status === 'expired').length,
    draft: assignments.filter((a) => a.status === 'draft').length,
  }

  const getStatusBadge = (status: Assignment['status']) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-100 text-emerald-700'
      case 'expired':
        return 'bg-gray-100 text-gray-700'
      case 'draft':
        return 'bg-amber-100 text-amber-700'
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Assignments</h1>
            <p className="text-muted-foreground mt-1">
              Create and manage class assignments
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Assignment
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.active}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Clock className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.expired}</p>
                <p className="text-sm text-muted-foreground">Expired</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.draft}</p>
                <p className="text-sm text-muted-foreground">Drafts</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search assignments..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(['all', 'active', 'expired', 'draft'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    statusFilter === status
                      ? 'bg-emerald-600 text-white'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Assignments List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssignments.map((assignment) => (
            <div
              key={assignment.id}
              className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadge(assignment.status)}`}>
                    {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                  </span>
                  <div className="relative group">
                    <button className="p-1 hover:bg-muted rounded transition-colors">
                      <MoreVertical className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <div className="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-lg border border-border z-10 hidden group-hover:block">
                      <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                        <Edit className="w-4 h-4" />
                        Edit
                      </button>
                      <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>

                <h3 className="text-lg font-semibold text-foreground mb-2">{assignment.title}</h3>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BookOpen className="w-4 h-4" />
                    <span>{assignment.class} - {assignment.subject}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Due: {formatDate(assignment.dueDate)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>Total Marks: {assignment.totalMarks}</span>
                  </div>
                </div>

                {/* Submission Progress */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Submissions</span>
                    <span className="font-medium text-foreground">
                      {assignment.submissionsCount}/{assignment.totalStudents}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{
                        width: `${(assignment.submissionsCount / assignment.totalStudents) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-border bg-muted/30 p-3 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Created: {formatDate(assignment.createdAt)}
                </span>
                <a
                  href={`/staff/assignments/${assignment.id}`}
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  View Submissions
                </a>
              </div>
            </div>
          ))}
        </div>

        {filteredAssignments.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg border border-border">
            <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">No assignments found</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {search ? 'Try adjusting your search' : 'Create your first assignment'}
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Assignment
            </button>
          </div>
        )}

        {/* Create Assignment Modal */}
        {isCreateModalOpen && (
          <CreateAssignmentModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
          />
        )}
      </div>
    </StaffLayout>
  )
}

interface CreateAssignmentModalProps {
  isOpen: boolean
  onClose: () => void
}

function CreateAssignmentModal({ isOpen, onClose }: CreateAssignmentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const classes = [
    { id: '1', name: 'Class 10-A' },
    { id: '2', name: 'Class 9-B' },
    { id: '3', name: 'Class 11-A' },
    { id: '4', name: 'Class 8-C' },
    { id: '5', name: 'Class 10-B' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      // TODO: Call API to create assignment
      await new Promise((resolve) => setTimeout(resolve, 1000))
      onClose()
    } catch (error) {
      console.error('Failed to create assignment:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">New Assignment</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              placeholder="Assignment title"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Class *
              </label>
              <select
                required
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
              >
                <option value="">Select class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Total Marks *
              </label>
              <input
                type="number"
                required
                min="1"
                className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                placeholder="e.g., 20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Due Date *
            </label>
            <input
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 resize-none"
              placeholder="Assignment instructions..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              className="px-4 py-2.5 text-sm font-medium text-foreground border border-input rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Creating...' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
