/**
 * SubjectsTeachersTab - Manage subject-teacher assignments for a section
 * Shows grade subjects with assigned teachers, allows assigning/editing/removing
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  UserCheck,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { academicsService } from '../../../services/api/academicsApi'
import type { Section, Subject, SubjectTeacher } from '../../../services/api/academicsApi'
import { employeeApi } from '../../../services/api/hrApi'
import {
  useSubjectTeachers,
  useCreateSubjectTeacher,
  useUpdateSubjectTeacher,
  useDeleteSubjectTeacher,
} from '../../../hooks/useSubjectTeachers'

interface SubjectsTeachersTabProps {
  section: Section
}

export function SubjectsTeachersTab({ section }: SubjectsTeachersTabProps) {
  const { confirm, dialog: confirmDialog } = useConfirm()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [assigningSubjectId, setAssigningSubjectId] = useState<string | null>(null)
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [periodsPerWeek, setPeriodsPerWeek] = useState('')

  // Fetch subject-teacher assignments for this section
  const { data: stData, isLoading: stLoading } = useSubjectTeachers({
    section: section.id,
    academic_year: section.academic_year,
  })

  // Fetch grade details to get subjects list
  const { data: gradeData } = useQuery({
    queryKey: ['grade', section.grade],
    queryFn: () => academicsService.getGrade(section.grade),
  })

  // Fetch employees for teacher dropdown
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: () => employeeApi.getAll(),
    staleTime: 5 * 60 * 1000,
  })

  const createMutation = useCreateSubjectTeacher()
  const updateMutation = useUpdateSubjectTeacher()
  const deleteMutation = useDeleteSubjectTeacher()

  // Only staff whose login has a UserProfile can be a SubjectTeacher
  const teachers = (employees ?? []).filter((e) => !!e.user_profile_id)
  const assignments = stData?.results ?? []
  const gradeSubjects: Subject[] = gradeData?.subjects ?? []

  // Build a map of subject_id -> assignment
  const assignmentMap = new Map<string, SubjectTeacher>()
  for (const a of assignments) {
    assignmentMap.set(a.subject_info.id, a)
  }

  const handleAssign = async (subjectId: string) => {
    if (!selectedTeacher) {
      toast.error('Please select a teacher')
      return
    }
    try {
      await createMutation.mutateAsync({
        section: section.id,
        subject: subjectId,
        teacher: selectedTeacher,
        academic_year: section.academic_year,
        periods_per_week: periodsPerWeek ? parseInt(periodsPerWeek) : undefined,
      })
      toast.success('Teacher assigned successfully')
      resetForm()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to assign teacher'
      toast.error(message)
    }
  }

  const handleUpdate = async (assignmentId: string) => {
    const data: Record<string, unknown> = {}
    if (selectedTeacher) data.teacher = selectedTeacher
    if (periodsPerWeek) data.periods_per_week = parseInt(periodsPerWeek)

    try {
      await updateMutation.mutateAsync({ id: assignmentId, data })
      toast.success('Assignment updated')
      resetForm()
    } catch {
      toast.error('Failed to update assignment')
    }
  }

  const handleDelete = async (assignmentId: string) => {
    if (!(await confirm({
      title: 'Remove this teacher assignment?',
      description: 'The teacher will no longer be assigned to this subject for this section. You can assign them again later.',
      confirmLabel: 'Remove assignment',
      destructive: true,
    }))) return
    try {
      await deleteMutation.mutateAsync(assignmentId)
      toast.success('Assignment removed')
    } catch {
      toast.error('Failed to remove assignment')
    }
  }

  const startEditing = (assignment: SubjectTeacher) => {
    setEditingId(assignment.id)
    setAssigningSubjectId(null)
    setSelectedTeacher(assignment.teacher_info.id)
    setPeriodsPerWeek(assignment.periods_per_week?.toString() ?? '')
  }

  const startAssigning = (subjectId: string) => {
    setAssigningSubjectId(subjectId)
    setEditingId(null)
    setSelectedTeacher('')
    setPeriodsPerWeek('')
  }

  const resetForm = () => {
    setEditingId(null)
    setAssigningSubjectId(null)
    setSelectedTeacher('')
    setPeriodsPerWeek('')
  }

  if (stLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (gradeSubjects.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h3 className="text-lg font-medium text-gray-900 mb-1">No Subjects Configured</h3>
        <p className="text-sm text-gray-500">
          Add subjects to {section.grade_name} from the Grades management page first.
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200">
      {confirmDialog}
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Subjects & Teachers</h3>
          <span className="text-sm text-gray-500">
            ({assignments.length}/{gradeSubjects.length} assigned)
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-3">Subject</th>
              <th className="px-6 py-3">Code</th>
              <th className="px-6 py-3">Teacher</th>
              <th className="px-6 py-3">Periods/Week</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {gradeSubjects.map((subject) => {
              const assignment = assignmentMap.get(subject.id)
              const isEditing = editingId === assignment?.id
              const isAssigning = assigningSubjectId === subject.id

              return (
                <tr key={subject.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{subject.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{subject.code}</td>
                  <td className="px-6 py-4">
                    {(isEditing || isAssigning) ? (
                      <select
                        value={selectedTeacher}
                        onChange={(e) => setSelectedTeacher(e.target.value)}
                        className="block w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-blue-500"
                      >
                        <option value="">Select teacher...</option>
                        {/* SubjectTeacher.teacher is a UserProfile id, not the EmployeeProfile id */}
                        {teachers.map((emp) => (
                          <option key={emp.id} value={emp.user_profile_id ?? ''}>
                            {emp.name}
                          </option>
                        ))}
                      </select>
                    ) : assignment ? (
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-green-500" />
                        <span className="text-sm text-gray-900">{assignment.teacher_info.full_name}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400 italic">Not assigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {(isEditing || isAssigning) ? (
                      <input
                        type="number"
                        min="1"
                        max="15"
                        value={periodsPerWeek}
                        onChange={(e) => setPeriodsPerWeek(e.target.value)}
                        placeholder="e.g. 5"
                        className="w-20 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-blue-500"
                      />
                    ) : (
                      <span className="text-sm text-gray-600">
                        {assignment?.periods_per_week ?? '—'}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {(isEditing || isAssigning) ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => isEditing ? handleUpdate(assignment!.id) : handleAssign(subject.id)}
                          disabled={createMutation.isPending || updateMutation.isPending}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          onClick={resetForm}
                          className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : assignment ? (
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => startEditing(assignment)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 rounded-md hover:bg-blue-50"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(assignment.id)}
                          disabled={deleteMutation.isPending}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 disabled:opacity-50"
                          title="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startAssigning(subject.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100"
                      >
                        <Plus className="h-3 w-3" /> Assign
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
