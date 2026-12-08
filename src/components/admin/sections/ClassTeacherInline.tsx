/**
 * ClassTeacherInline - Inline class teacher assignment for section detail
 */

import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { UserCircle, Edit2, X, Check, Search } from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import { employeeApi } from '../../../services/api/hrApi'
import type { Section } from '../../../services/api/academicsApi'

interface ClassTeacherInlineProps {
  section: Section
  onRefresh: () => void
}

export function ClassTeacherInline({ section, onRefresh }: ClassTeacherInlineProps) {
  const [editing, setEditing] = useState(false)
  const [search, setSearch] = useState('')

  const { data: employees } = useQuery({
    queryKey: ['employees-for-teacher', search],
    queryFn: () => employeeApi.getAll({ search: search || undefined, status: 'active' }),
    enabled: editing,
  })

  const assignMutation = useMutation({
    mutationFn: (teacherId: string | null) =>
      academicsService.assignClassTeacher(section.id, teacherId),
    onSuccess: (data) => {
      toast.success(data.message)
      setEditing(false)
      setSearch('')
      onRefresh()
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Failed to assign class teacher')
    },
  })

  const teacher = section.class_teacher_info
  const teachers = (employees ?? []).filter((e) => !!e.user_profile_id)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Class Teacher</h3>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            <Edit2 className="h-3.5 w-3.5" />
            {teacher ? 'Change' : 'Assign'}
          </button>
        )}
        {editing && (
          <button
            onClick={() => { setEditing(false); setSearch('') }}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
          >
            <X className="h-3.5 w-3.5" />
            Cancel
          </button>
        )}
      </div>

      {!editing && teacher && (
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
            <UserCircle className="h-7 w-7 text-blue-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{teacher.full_name}</p>
            <p className="text-sm text-gray-500">{teacher.email || 'No email'}</p>
            {teacher.phone && (
              <p className="text-sm text-gray-500">{teacher.phone}</p>
            )}
          </div>
        </div>
      )}

      {!editing && !teacher && (
        <div className="flex flex-col items-center py-4 text-center">
          <UserCircle className="h-10 w-10 text-gray-300 mb-2" />
          <p className="text-sm text-gray-500">No class teacher assigned</p>
        </div>
      )}

      {editing && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teachers..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              autoFocus
            />
          </div>

          <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y">
            {teacher && (
              <button
                onClick={() => assignMutation.mutate(null)}
                disabled={assignMutation.isPending}
                className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                Remove current teacher
              </button>
            )}
            {/* Section.class_teacher is a UserProfile id, not the EmployeeProfile id */}
            {teachers.map((emp) => (
              <button
                key={emp.id}
                onClick={() => assignMutation.mutate(emp.user_profile_id!)}
                disabled={assignMutation.isPending}
                className={`w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors flex items-center justify-between ${
                  section.class_teacher === emp.user_profile_id ? 'bg-blue-50' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">{emp.name}</p>
                  <p className="text-xs text-gray-500">
                    {emp.designation_name} &middot; {emp.department_name}
                  </p>
                </div>
                {section.class_teacher === emp.user_profile_id && (
                  <Check className="h-4 w-4 text-blue-600" />
                )}
              </button>
            ))}
            {employees && teachers.length === 0 && (
              <div className="px-3 py-4 text-center text-sm text-gray-500">
                No teachers found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
