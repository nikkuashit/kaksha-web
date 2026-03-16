/**
 * Student Assignments Page
 * View and manage assignments
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  BookOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  FileText,
  Upload,
  ChevronDown,
  Filter,
} from 'lucide-react'

export const Route = createFileRoute('/student/assignments')({
  component: StudentAssignments,
})

type AssignmentStatus = 'all' | 'pending' | 'submitted' | 'graded' | 'overdue'

interface Assignment {
  id: string
  title: string
  subject: string
  teacher: string
  assignedDate: string
  dueDate: string
  status: 'pending' | 'submitted' | 'graded' | 'overdue'
  priority: 'high' | 'medium' | 'low'
  description: string
  submittedDate?: string
  grade?: string
  feedback?: string
  attachments?: string[]
}

function StudentAssignments() {
  const [selectedStatus, setSelectedStatus] = useState<AssignmentStatus>('all')
  const [selectedSubject, setSelectedSubject] = useState('all')

  // Mock assignments data
  const assignments: Assignment[] = [
    {
      id: '1',
      title: 'Chapter 5 - Quadratic Equations Problems',
      subject: 'Mathematics',
      teacher: 'Mrs. Sharma',
      assignedDate: '2024-03-10',
      dueDate: '2024-03-15',
      status: 'pending',
      priority: 'high',
      description: 'Solve problems 1-20 from Exercise 5.2. Show all working steps.',
    },
    {
      id: '2',
      title: 'Lab Report - Photosynthesis Experiment',
      subject: 'Science',
      teacher: 'Dr. Patel',
      assignedDate: '2024-03-08',
      dueDate: '2024-03-16',
      status: 'pending',
      priority: 'medium',
      description: 'Write a detailed lab report on the photosynthesis experiment conducted in class.',
      attachments: ['Lab Instructions.pdf'],
    },
    {
      id: '3',
      title: 'Book Review - The Guide by R.K. Narayan',
      subject: 'English',
      teacher: 'Mr. Verma',
      assignedDate: '2024-03-05',
      dueDate: '2024-03-20',
      status: 'pending',
      priority: 'low',
      description: 'Write a 500-word book review covering plot, characters, and themes.',
    },
    {
      id: '4',
      title: 'Essay on Environmental Conservation',
      subject: 'Hindi',
      teacher: 'Mrs. Gupta',
      assignedDate: '2024-03-01',
      dueDate: '2024-03-12',
      status: 'submitted',
      priority: 'medium',
      description: 'Write an essay on environmental conservation in Hindi (minimum 300 words).',
      submittedDate: '2024-03-11',
    },
    {
      id: '5',
      title: 'Map Work - Indian Rivers',
      subject: 'Social Studies',
      teacher: 'Mr. Singh',
      assignedDate: '2024-02-28',
      dueDate: '2024-03-08',
      status: 'graded',
      priority: 'medium',
      description: 'Mark all major rivers of India on an outline map.',
      submittedDate: '2024-03-07',
      grade: 'A',
      feedback: 'Excellent work! All rivers marked correctly with proper labeling.',
    },
    {
      id: '6',
      title: 'Python Programming Assignment',
      subject: 'Computer Science',
      teacher: 'Ms. Rao',
      assignedDate: '2024-02-25',
      dueDate: '2024-03-05',
      status: 'graded',
      priority: 'high',
      description: 'Create a calculator program using Python with basic arithmetic operations.',
      submittedDate: '2024-03-04',
      grade: 'A+',
      feedback: 'Excellent code structure and error handling. Well done!',
    },
    {
      id: '7',
      title: 'Trigonometry Worksheet',
      subject: 'Mathematics',
      teacher: 'Mrs. Sharma',
      assignedDate: '2024-02-20',
      dueDate: '2024-02-28',
      status: 'overdue',
      priority: 'high',
      description: 'Complete the trigonometry worksheet with all questions.',
    },
  ]

  const subjects = ['all', ...new Set(assignments.map((a) => a.subject))]

  const filteredAssignments = assignments.filter((assignment) => {
    if (selectedStatus !== 'all' && assignment.status !== selectedStatus) {return false}
    if (selectedSubject !== 'all' && assignment.subject !== selectedSubject) {return false}
    return true
  })

  const stats = {
    total: assignments.length,
    pending: assignments.filter((a) => a.status === 'pending').length,
    submitted: assignments.filter((a) => a.status === 'submitted').length,
    graded: assignments.filter((a) => a.status === 'graded').length,
    overdue: assignments.filter((a) => a.status === 'overdue').length,
  }

  const getStatusColor = (status: Assignment['status']) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-100 text-amber-700'
      case 'submitted':
        return 'bg-blue-100 text-blue-700'
      case 'graded':
        return 'bg-emerald-100 text-emerald-700'
      case 'overdue':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getPriorityColor = (priority: Assignment['priority']) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500'
      case 'medium':
        return 'bg-amber-500'
      case 'low':
        return 'bg-emerald-500'
      default:
        return 'bg-gray-500'
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const getDaysRemaining = (dueDate: string) => {
    const due = new Date(dueDate)
    const today = new Date()
    const diff = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
          <p className="text-muted-foreground mt-1">View and manage your assignments</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-600">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Upload className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600">{stats.submitted}</p>
                <p className="text-xs text-muted-foreground">Submitted</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">{stats.graded}</p>
                <p className="text-xs text-muted-foreground">Graded</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Filters:</span>
            </div>

            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as AssignmentStatus)}
                className="appearance-none bg-white border border-border rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="submitted">Submitted</option>
                <option value="graded">Graded</option>
                <option value="overdue">Overdue</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="appearance-none bg-white border border-border rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Subjects</option>
                {subjects.filter((s) => s !== 'all').map((subject) => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Assignments List */}
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => {
            const daysRemaining = getDaysRemaining(assignment.dueDate)
            return (
              <div
                key={assignment.id}
                className="bg-white rounded-lg border border-border p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4">
                  {/* Priority Indicator */}
                  <div className={`w-1 self-stretch rounded-full ${getPriorityColor(assignment.priority)}`} />

                  <div className="flex-1">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-foreground">{assignment.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-muted-foreground">{assignment.subject}</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-sm text-muted-foreground">{assignment.teacher}</span>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(assignment.status)}`}>
                        {assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-muted-foreground mt-3">{assignment.description}</p>

                    {/* Attachments */}
                    {assignment.attachments && assignment.attachments.length > 0 && (
                      <div className="flex items-center gap-2 mt-3">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        {assignment.attachments.map((file, index) => (
                          <span key={index} className="text-sm text-blue-600 hover:underline cursor-pointer">
                            {file}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Dates and Actions */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                      <div className="flex items-center gap-6 text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Calendar className="w-4 h-4" />
                          <span>Assigned: {formatDate(assignment.assignedDate)}</span>
                        </div>
                        <div className={`flex items-center gap-1 ${
                          assignment.status === 'overdue' ? 'text-red-600' :
                          daysRemaining <= 2 && assignment.status === 'pending' ? 'text-amber-600' :
                          'text-muted-foreground'
                        }`}>
                          <Clock className="w-4 h-4" />
                          <span>Due: {formatDate(assignment.dueDate)}</span>
                          {assignment.status === 'pending' && daysRemaining > 0 && (
                            <span className="text-xs">({daysRemaining} days left)</span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        {assignment.status === 'pending' && (
                          <button className="px-4 py-2 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700 transition-colors">
                            Submit
                          </button>
                        )}
                        {assignment.status === 'submitted' && (
                          <span className="text-sm text-blue-600">
                            Submitted on {formatDate(assignment.submittedDate!)}
                          </span>
                        )}
                        {assignment.status === 'graded' && (
                          <div className="text-right">
                            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                              Grade: {assignment.grade}
                            </span>
                            {assignment.feedback && (
                              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                                {assignment.feedback}
                              </p>
                            )}
                          </div>
                        )}
                        {assignment.status === 'overdue' && (
                          <button className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors">
                            Submit Late
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {filteredAssignments.length === 0 && (
            <div className="bg-white rounded-lg border border-border p-10 text-center">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground">No assignments found</h3>
              <p className="text-muted-foreground mt-1">
                Try adjusting your filters to see more assignments.
              </p>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  )
}
