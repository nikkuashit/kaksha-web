/**
 * SectionExamsTab - View and manage exams for a section
 * Lists exams filtered by section, allows creating new exams via ExamModal
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import {
  ClipboardList,
  Plus,
  Calendar,
  Lock,
  Eye,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Section } from '../../../services/api/academicsApi'
import { academicsService } from '../../../services/api/academicsApi'
import { useExams, useExamTypes, useCreateExam } from '../../../hooks/useExams'
import type { ExamCreate, ExamListItem } from '../../../types/exams.types'
import { ExamModal } from '../exams/ExamModal'
import { useQuery } from '@tanstack/react-query'

interface SectionExamsTabProps {
  section: Section
}

export function SectionExamsTab({ section }: SectionExamsTabProps) {
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filterExamType, setFilterExamType] = useState('')
  const [filterSubject, setFilterSubject] = useState('')

  // Fetch exams for this section
  const { data: examsData, isLoading } = useExams({
    class: section.id,
  })

  // Fetch exam types for filter + modal
  const { data: examTypesData } = useExamTypes()

  // Fetch grade data for subjects list
  const { data: gradeData } = useQuery({
    queryKey: ['grade', section.grade],
    queryFn: () => academicsService.getGrade(section.grade),
  })

  // Fetch sections, grades, and academic years for modal
  const { data: sectionsData } = useQuery({
    queryKey: ['sections'],
    queryFn: () => academicsService.getSections(),
  })

  const { data: gradesData } = useQuery({
    queryKey: ['grades'],
    queryFn: () => academicsService.getGrades(),
  })

  const { data: academicYearsData } = useQuery({
    queryKey: ['academic-years'],
    queryFn: () => academicsService.getAcademicYears(),
  })

  const createExamMutation = useCreateExam()

  const exams = examsData?.results ?? []
  const examTypes = examTypesData ?? []
  const subjects = gradeData?.subjects ?? []

  // Apply client-side filters
  const filteredExams = exams.filter((exam) => {
    if (filterExamType && exam.exam_type !== filterExamType) return false
    if (filterSubject && exam.subject !== filterSubject) return false
    return true
  })

  const handleCreateExam = async (data: ExamCreate) => {
    try {
      await createExamMutation.mutateAsync(data)
      toast.success('Exam created successfully')
      setShowCreateModal(false)
    } catch {
      toast.error('Failed to create exam')
    }
  }

  const getStatusBadge = (exam: ExamListItem) => {
    if (exam.is_locked) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-full">
          <Lock className="h-3 w-3" /> Locked
        </span>
      )
    }
    if (exam.is_published) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
          <Eye className="h-3 w-3" /> Published
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
        <FileText className="h-3 w-3" /> Draft
      </span>
    )
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString(intlLocale(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-purple-600" />
            <h3 className="text-lg font-semibold text-gray-900">Exams</h3>
            <span className="text-sm text-gray-500">({exams.length} total)</span>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700"
          >
            <Plus className="h-4 w-4" /> Create Exam
          </button>
        </div>

        {/* Filters */}
        {exams.length > 0 && (
          <div className="px-6 py-3 border-b border-gray-100 flex gap-3">
            <select
              value={filterExamType}
              onChange={(e) => setFilterExamType(e.target.value)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-purple-500 focus:ring-purple-500"
            >
              <option value="">All Exam Types</option>
              {examTypes.map((et) => (
                <option key={et.id} value={et.id}>{et.name}</option>
              ))}
            </select>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-purple-500 focus:ring-purple-500"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Table */}
        {filteredExams.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <ClipboardList className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">
              {exams.length === 0
                ? 'No exams created for this section yet'
                : 'No exams match the selected filters'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Exam</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3">Max Marks</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Marks Entry</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredExams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{exam.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{exam.exam_type_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{exam.subject_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{exam.max_marks}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(exam.exam_date)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`font-medium ${exam.marks_entered_count === exam.total_students ? 'text-green-600' : 'text-amber-600'}`}>
                        {exam.marks_entered_count}/{exam.total_students}
                      </span>
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(exam)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Exam Modal */}
      {showCreateModal && (
        <ExamModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSave={handleCreateExam}
          examTypes={examTypes}
          grades={gradesData?.results ?? []}
          sections={sectionsData?.results ?? []}
          subjects={subjects}
          academicYears={academicYearsData?.results ?? []}
          isLoading={createExamMutation.isPending}
        />
      )}
    </div>
  )
}
