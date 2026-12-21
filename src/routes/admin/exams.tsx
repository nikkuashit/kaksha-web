/**
 * Exam Management Route
 * Admin page for managing exams, entering marks, and viewing results
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  FileText,
  Plus,
  BookOpen,
  ClipboardCheck,
  Settings,
  Loader2,
  Pencil,
  Trash2,
  Lock,
  Unlock,
  Eye,
  Calendar,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PageHeader, StatsCard, StatsGrid } from '../../components/shared'
import { ExamModal, ExamTypeModal, MarksEntrySheet } from '../../components/admin/exams'
import {
  useExams,
  useExamTypes,
  useGradingScales,
  useCreateExam,
  useUpdateExam,
  useDeleteExam,
  useLockExam,
  useUnlockExam,
  useExamMarks,
  useBulkCreateMarks,
  useCreateExamType,
  useUpdateExamType,
  useDeleteExamType,
} from '../../hooks/useExams'
import { useAcademicYears, useGrades, useSections, useSubjects } from '../../hooks/useAcademics'
import type { ExamListItem, ExamCreate, ExamFilters, BulkMarkEntry, ExamType, ExamTypeCreate } from '../../types/exams.types'

// Tab configuration
type TabId = 'exams' | 'marks' | 'settings'

interface Tab {
  id: TabId
  label: string
  icon: React.ElementType
}

const TABS: Tab[] = [
  { id: 'exams', label: 'Exams', icon: FileText },
  { id: 'marks', label: 'Grade Entry', icon: ClipboardCheck },
  { id: 'settings', label: 'Exam Types & Scales', icon: Settings },
]

interface ExamsSearchParams {
  tab?: TabId
  exam_type?: string
  academic_year?: string
  class?: string
  subject?: string
  selected_exam?: string
}

export const Route = createFileRoute('/admin/exams')({
  component: ExamsManager,
  validateSearch: (search: Record<string, unknown>): ExamsSearchParams => {
    return {
      tab: (search.tab as TabId) || 'exams',
      exam_type: typeof search.exam_type === 'string' ? search.exam_type : undefined,
      academic_year: typeof search.academic_year === 'string' ? search.academic_year : undefined,
      class: typeof search.class === 'string' ? search.class : undefined,
      subject: typeof search.subject === 'string' ? search.subject : undefined,
      selected_exam: typeof search.selected_exam === 'string' ? search.selected_exam : undefined,
    }
  },
})

function ExamsManager() {
  const navigate = useNavigate({ from: Route.fullPath })
  const search = Route.useSearch()
  const { confirm, dialog: confirmDialog } = useConfirm()
  const activeTab = search.tab || 'exams'

  // Modal states
  const [isExamModalOpen, setIsExamModalOpen] = useState(false)
  const [selectedExam, setSelectedExam] = useState<ExamListItem | null>(null)
  const [isExamTypeModalOpen, setIsExamTypeModalOpen] = useState(false)
  const [selectedExamType, setSelectedExamType] = useState<ExamType | null>(null)

  // Filters
  const filters: ExamFilters = {
    exam_type: search.exam_type,
    academic_year: search.academic_year,
    class: search.class,
    subject: search.subject,
  }

  // Data queries
  const { data: examsData, isLoading: isLoadingExams, refetch: refetchExams } = useExams(filters)
  const { data: examTypes = [], isLoading: isLoadingTypes } = useExamTypes()
  const { data: gradingScales = [], isLoading: isLoadingScales } = useGradingScales()
  const { data: academicYearsData } = useAcademicYears()
  const { data: gradesData } = useGrades()
  const { data: sectionsData } = useSections()
  const { data: subjectsData } = useSubjects()

  // Extract arrays from paginated responses
  const academicYears = academicYearsData?.results || []
  const grades = gradesData?.results || []
  const sections = sectionsData?.results || []
  const subjects = subjectsData?.results || []

  // Selected exam for marks entry
  const selectedExamForMarks = search.selected_exam
  const { data: examMarks = [], isLoading: isLoadingMarks, refetch: refetchMarks } = useExamMarks(selectedExamForMarks || '')
  const examForMarks = examsData?.results?.find((e) => e.id === selectedExamForMarks)

  // Mutations
  const createExamMutation = useCreateExam()
  const updateExamMutation = useUpdateExam()
  const deleteExamMutation = useDeleteExam()
  const lockExamMutation = useLockExam()
  const unlockExamMutation = useUnlockExam()
  const bulkCreateMarksMutation = useBulkCreateMarks()
  const createExamTypeMutation = useCreateExamType()
  const updateExamTypeMutation = useUpdateExamType()
  const deleteExamTypeMutation = useDeleteExamType()

  const exams = examsData?.results || []
  const isLoading = isLoadingExams || isLoadingTypes || isLoadingScales

  // Calculate stats
  const stats = {
    totalExams: exams.length,
    publishedExams: exams.filter((e) => e.is_published).length,
    lockedExams: exams.filter((e) => e.is_locked).length,
    pendingMarks: exams.reduce((sum, e) => sum + (e.total_students - e.marks_entered_count), 0),
  }

  const handleTabChange = (tabId: TabId) => {
    navigate({
      search: (prev) => ({ ...prev, tab: tabId }),
    })
  }

  const handleFilterChange = (key: keyof ExamsSearchParams, value: string | undefined) => {
    navigate({
      search: (prev) => ({ ...prev, [key]: value }),
    })
  }

  const handleCreateExam = () => {
    setSelectedExam(null)
    setIsExamModalOpen(true)
  }

  const handleEditExam = (exam: ExamListItem) => {
    setSelectedExam(exam)
    setIsExamModalOpen(true)
  }

  const handleSaveExam = async (data: ExamCreate) => {
    if (selectedExam) {
      await updateExamMutation.mutateAsync({ id: selectedExam.id, data })
    } else {
      await createExamMutation.mutateAsync(data)
    }
    refetchExams()
  }

  const handleDeleteExam = async (exam: ExamListItem) => {
    if (await confirm({
      title: `Delete "${exam.name}"?`,
      description: 'The exam and any marks entered for it will be permanently deleted. This cannot be undone.',
      confirmLabel: 'Delete exam',
      destructive: true,
    })) {
      try {
        await deleteExamMutation.mutateAsync(exam.id)
        toast.success('Exam deleted successfully')
        refetchExams()
      } catch {
        toast.error('Failed to delete exam')
      }
    }
  }

  const handleToggleLock = async (exam: ExamListItem) => {
    try {
      if (exam.is_locked) {
        await unlockExamMutation.mutateAsync(exam.id)
        toast.success('Exam unlocked')
      } else {
        await lockExamMutation.mutateAsync(exam.id)
        toast.success('Exam locked')
      }
      refetchExams()
    } catch {
      toast.error('Failed to update exam lock status')
    }
  }

  const handleSelectExamForMarks = (examId: string) => {
    navigate({
      search: (prev) => ({ ...prev, tab: 'marks', selected_exam: examId }),
    })
  }

  const handleSaveMarks = async (marks: BulkMarkEntry[]) => {
    if (!selectedExamForMarks) return
    await bulkCreateMarksMutation.mutateAsync({
      examId: selectedExamForMarks,
      marks,
    })
    refetchMarks()
    refetchExams()
  }

  // Exam Type handlers
  const handleCreateExamType = () => {
    setSelectedExamType(null)
    setIsExamTypeModalOpen(true)
  }

  const handleEditExamType = (examType: ExamType) => {
    setSelectedExamType(examType)
    setIsExamTypeModalOpen(true)
  }

  const handleSaveExamType = async (data: ExamTypeCreate) => {
    if (selectedExamType) {
      await updateExamTypeMutation.mutateAsync({ id: selectedExamType.id, data })
      toast.success('Exam type updated successfully')
    } else {
      await createExamTypeMutation.mutateAsync(data)
      toast.success('Exam type created successfully')
    }
  }

  const handleDeleteExamType = async (examType: ExamType) => {
    if (await confirm({
      title: `Delete exam type "${examType.name}"?`,
      description: 'Exams that use this type may be affected. This cannot be undone.',
      confirmLabel: 'Delete exam type',
      destructive: true,
    })) {
      try {
        await deleteExamTypeMutation.mutateAsync(examType.id)
        toast.success('Exam type deleted successfully')
      } catch {
        toast.error('Failed to delete exam type')
      }
    }
  }

  return (
    <AdminLayout width="wide">
      {confirmDialog}
      <div className="space-y-6">
        {/* Page Header */}
        <PageHeader
          title="Exam Management"
          description="Create exams, enter marks, and manage grading scales"
        >
          {activeTab === 'exams' && (
            <button
              onClick={handleCreateExam}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Exam
            </button>
          )}
        </PageHeader>

        {/* Stats */}
        <StatsGrid>
          <StatsCard
            label="Total Exams"
            value={stats.totalExams}
            icon={FileText}
          />
          <StatsCard
            label="Published"
            value={stats.publishedExams}
            icon={Eye}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
          />
          <StatsCard
            label="Locked"
            value={stats.lockedExams}
            icon={Lock}
            iconBgColor="bg-yellow-100"
            iconColor="text-yellow-600"
          />
          <StatsCard
            label="Pending Marks"
            value={stats.pendingMarks}
            icon={ClipboardCheck}
            iconBgColor="bg-red-100"
            iconColor="text-red-600"
          />
        </StatsGrid>

        {/* Tab Navigation */}
        <div className="bg-white rounded-xl border border-border">
          <div className="border-b border-border">
            <nav className="flex -mb-px overflow-x-auto">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                      isActive
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="p-6">
            {/* Exams Tab */}
            {activeTab === 'exams' && (
              <div className="space-y-4">
                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <select
                    value={search.exam_type || ''}
                    onChange={(e) => handleFilterChange('exam_type', e.target.value || undefined)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">All Exam Types</option>
                    {examTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={search.academic_year || ''}
                    onChange={(e) => handleFilterChange('academic_year', e.target.value || undefined)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">All Academic Years</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={search.class || ''}
                    onChange={(e) => handleFilterChange('class', e.target.value || undefined)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">All Classes</option>
                    {sections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={search.subject || ''}
                    onChange={(e) => handleFilterChange('subject', e.target.value || undefined)}
                    className="px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Exams Table */}
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : exams.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">No Exams Found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Create your first exam to get started.
                    </p>
                    <button
                      onClick={handleCreateExam}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg"
                    >
                      <Plus className="w-4 h-4" />
                      Create Exam
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/30 border-b border-border">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                            Exam Name
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                            Type
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                            Class
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">
                            Subject
                          </th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-foreground">
                            Date
                          </th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-foreground">
                            Marks
                          </th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-foreground">
                            Progress
                          </th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-foreground">
                            Status
                          </th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-foreground">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {exams.map((exam) => (
                          <tr key={exam.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <span className="font-medium text-foreground">{exam.name}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {exam.exam_type_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {exam.class_name ?? 'All Sections'}
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {exam.subject_name}
                            </td>
                            <td className="px-4 py-3 text-center text-sm text-muted-foreground">
                              <div className="flex items-center justify-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(exam.exam_date).toLocaleDateString(intlLocale())}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center text-sm">
                              <span className="font-medium">{exam.max_marks}</span>
                              <span className="text-muted-foreground"> / {exam.passing_marks}</span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Users className="w-3 h-3 text-muted-foreground" />
                                <span className="text-sm">
                                  <span className={exam.marks_entered_count === exam.total_students ? 'text-green-600' : 'text-amber-600'}>
                                    {exam.marks_entered_count}
                                  </span>
                                  /{exam.total_students}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {exam.is_locked ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-amber-700 bg-amber-100 rounded-full">
                                    <Lock className="w-3 h-3" />
                                    Locked
                                  </span>
                                ) : exam.is_published ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                                    <Eye className="w-3 h-3" />
                                    Published
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
                                    Draft
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleSelectExamForMarks(exam.id)}
                                  className="p-2 text-muted-foreground hover:text-primary rounded-lg transition-colors"
                                  title="Enter Marks"
                                >
                                  <ClipboardCheck className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEditExam(exam)}
                                  disabled={exam.is_locked}
                                  className="p-2 text-muted-foreground hover:text-primary rounded-lg transition-colors disabled:opacity-50"
                                  title="Edit"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleToggleLock(exam)}
                                  className="p-2 text-muted-foreground hover:text-amber-600 rounded-lg transition-colors"
                                  title={exam.is_locked ? 'Unlock' : 'Lock'}
                                >
                                  {exam.is_locked ? (
                                    <Unlock className="w-4 h-4" />
                                  ) : (
                                    <Lock className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleDeleteExam(exam)}
                                  disabled={exam.is_locked}
                                  className="p-2 text-muted-foreground hover:text-red-600 rounded-lg transition-colors disabled:opacity-50"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Marks Entry Tab */}
            {activeTab === 'marks' && (
              <div className="space-y-4">
                {/* Exam Selector */}
                <div className="flex items-center gap-4">
                  <label className="text-sm font-medium text-foreground">Select Exam:</label>
                  <select
                    value={selectedExamForMarks || ''}
                    onChange={(e) => handleFilterChange('selected_exam', e.target.value || undefined)}
                    className="flex-1 max-w-md px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Choose an exam</option>
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name} ({exam.class_name ?? 'All Sections'} - {exam.subject_name})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Marks Entry Sheet */}
                {selectedExamForMarks && examForMarks ? (
                  <MarksEntrySheet
                    examId={selectedExamForMarks}
                    examName={examForMarks.name}
                    maxMarks={examForMarks.max_marks}
                    passingMarks={examForMarks.passing_marks}
                    students={examMarks}
                    isLoading={isLoadingMarks}
                    isLocked={examForMarks.is_locked}
                    onSave={handleSaveMarks}
                  />
                ) : (
                  <div className="text-center py-12">
                    <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      Select an Exam
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Choose an exam from the dropdown above to enter marks.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Settings Tab - Exam Types & Grading Scales */}
            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Exam Types */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-foreground">Exam Types</h3>
                    <button
                      onClick={handleCreateExamType}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 rounded-md transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add
                    </button>
                  </div>
                  {isLoadingTypes ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    </div>
                  ) : examTypes.length === 0 ? (
                    <div className="text-center py-8 bg-muted/30 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-3">
                        No exam types configured.
                      </p>
                      <button
                        onClick={handleCreateExamType}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Create your first exam type
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {examTypes.map((type) => (
                        <div
                          key={type.id}
                          className="flex items-center justify-between p-4 bg-muted/30 rounded-lg group hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">{type.name}</span>
                              <span className="text-sm text-muted-foreground">
                                ({type.code})
                              </span>
                              <span
                                className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                  type.is_active
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {type.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Max Marks: {type.default_max_marks} | Weightage: {type.weightage}%
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleEditExamType(type)}
                              className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteExamType(type)}
                              className="p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Grading Scales */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-foreground">Grading Scales</h3>
                  {isLoadingScales ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    </div>
                  ) : gradingScales.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                      No grading scales configured.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {gradingScales.map((scale) => (
                        <div
                          key={scale.id}
                          className="p-4 bg-muted/30 rounded-lg space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-medium text-foreground">{scale.name}</span>
                              {scale.is_default && (
                                <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-full">
                                  Default
                                </span>
                              )}
                            </div>
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${
                                scale.is_active
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {scale.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          {scale.ranges && scale.ranges.length > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                              {scale.ranges.map((range) => (
                                <div
                                  key={range.id}
                                  className="p-2 bg-white rounded border border-border text-center"
                                >
                                  <div className="font-bold text-foreground">{range.grade}</div>
                                  <div className="text-muted-foreground">
                                    {range.min_percentage}% - {range.max_percentage}%
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Exam Modal */}
      <ExamModal
        isOpen={isExamModalOpen}
        onClose={() => setIsExamModalOpen(false)}
        onSave={handleSaveExam}
        exam={selectedExam}
        examTypes={examTypes}
        grades={grades}
        sections={sections}
        subjects={subjects}
        academicYears={academicYears}
        isLoading={createExamMutation.isPending || updateExamMutation.isPending}
      />

      {/* Exam Type Modal */}
      <ExamTypeModal
        isOpen={isExamTypeModalOpen}
        onClose={() => setIsExamTypeModalOpen(false)}
        onSave={handleSaveExamType}
        examType={selectedExamType}
        isLoading={createExamTypeMutation.isPending || updateExamTypeMutation.isPending}
      />
    </AdminLayout>
  )
}
