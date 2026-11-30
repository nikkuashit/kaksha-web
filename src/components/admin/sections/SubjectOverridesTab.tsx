/**
 * SubjectOverridesTab — Manage per-section subject additions/exclusions
 *
 * Shows:
 *  - Effective subjects (inherited from grade + overrides applied)
 *  - Current overrides with ability to remove
 *  - Add new override (add/exclude a subject)
 */

import { useState } from 'react'
import {
  BookOpen,
  Plus,
  Minus,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  useSubjectOverrides,
  useAddSubjectOverride,
  useRemoveSubjectOverride,
  useSubjects,
} from '../../../hooks/useAcademics'
import type { Section } from '../../../services/api/academicsApi'

interface SubjectOverridesTabProps {
  section: Section
}

export function SubjectOverridesTab({ section }: SubjectOverridesTabProps) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSubjectId, setNewSubjectId] = useState('')
  const [newOverrideType, setNewOverrideType] = useState<'add' | 'exclude'>('add')
  const [newReason, setNewReason] = useState('')

  const { data: overridesData, isLoading } = useSubjectOverrides(section.id)
  const { data: allSubjects } = useSubjects({ is_active: true })
  const addMutation = useAddSubjectOverride()
  const removeMutation = useRemoveSubjectOverride()

  const handleAddOverride = async () => {
    if (!newSubjectId) {
      toast.error('Please select a subject')
      return
    }

    try {
      await addMutation.mutateAsync({
        sectionId: section.id,
        payload: {
          subject_id: newSubjectId,
          override_type: newOverrideType,
          reason: newReason || undefined,
        },
      })
      toast.success('Subject override added')
      setShowAddForm(false)
      setNewSubjectId('')
      setNewReason('')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add override'
      toast.error(message)
    }
  }

  const handleRemoveOverride = async (overrideId: string, subjectName: string) => {
    try {
      await removeMutation.mutateAsync({
        sectionId: section.id,
        overrideId,
      })
      toast.success(`Override for ${subjectName} removed`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to remove override'
      toast.error(message)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  const overrides = overridesData?.overrides ?? []
  const effectiveSubjects = overridesData?.effective_subjects ?? []

  // Build list of subjects available for adding as override
  const allSubjectsList = allSubjects?.results ?? []
  const existingOverrideSubjectIds = new Set(overrides.map(o => o.subject_id))
  const availableSubjects = allSubjectsList.filter(
    (s) => !existingOverrideSubjectIds.has(s.id)
  )

  return (
    <div className="space-y-6">
      {/* Effective Subjects */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-700">
              Effective Subjects ({effectiveSubjects.length})
            </h3>
          </div>
          {overridesData?.has_overrides && (
            <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
              Has Overrides
            </span>
          )}
        </div>
        <div className="p-4">
          {effectiveSubjects.length === 0 ? (
            <p className="text-sm text-gray-500">No subjects configured for this section.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {effectiveSubjects.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {s.name}
                  {s.code && <span className="text-blue-400 text-xs">({s.code})</span>}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Current Overrides */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">
            Subject Overrides ({overrides.length})
          </h3>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Override
          </button>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Subject</label>
                <select
                  value={newSubjectId}
                  onChange={(e) => setNewSubjectId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="">Select subject...</option>
                  {availableSubjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
                <select
                  value={newOverrideType}
                  onChange={(e) => setNewOverrideType(e.target.value as 'add' | 'exclude')}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                >
                  <option value="add">Add (extra subject)</option>
                  <option value="exclude">Exclude (remove from grade)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="e.g. Advanced section"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleAddOverride}
                disabled={addMutation.isPending}
                className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {addMutation.isPending ? (
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Save
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setNewSubjectId('')
                  setNewReason('')
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Override List */}
        {overrides.length === 0 ? (
          <div className="p-6 text-center">
            <AlertCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              No overrides. This section inherits all subjects from its grade.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {overrides.map((override) => (
              <div key={override.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                      override.override_type === 'add'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {override.override_type === 'add' ? (
                      <Plus className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {override.override_type === 'add' ? 'Added' : 'Excluded'}
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    {override.subject_name}
                  </span>
                  {override.reason && (
                    <span className="text-xs text-gray-500">— {override.reason}</span>
                  )}
                </div>
                <button
                  onClick={() => handleRemoveOverride(override.id, override.subject_name)}
                  disabled={removeMutation.isPending}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                  title="Remove override"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
