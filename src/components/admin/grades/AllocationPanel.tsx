/**
 * AllocationPanel - Student allocation from grade pool to sections
 *
 * Three-step workflow:
 *  1. View pool students (unassigned to any section)
 *  2. Preview allocation (engine distributes students across sections)
 *  3. Commit allocation (persist assignments)
 */

import { useState } from 'react'
import {
  Users,
  Shuffle,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  UserCheck,
  UserX,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  usePoolStudents,
  useAllocationPreview,
  useCommitAllocation,
} from '../../../hooks/useAcademics'
import type {
  AllocationConstraints,
  AllocationPreviewResponse,
} from '../../../services/api/academicsApi'

interface AllocationPanelProps {
  gradeId: string
  gradeName: string
  onClose: () => void
}

type Step = 'pool' | 'preview' | 'done'

export function AllocationPanel({ gradeId, gradeName, onClose }: AllocationPanelProps) {
  const [step, setStep] = useState<Step>('pool')
  const [constraints, setConstraints] = useState<AllocationConstraints>({
    gender_mode: 'none',
    sort_by: 'roll_number',
  })
  const [preview, setPreview] = useState<AllocationPreviewResponse | null>(null)

  const { data: poolData, isLoading: poolLoading } = usePoolStudents(gradeId)
  const previewMutation = useAllocationPreview()
  const commitMutation = useCommitAllocation()

  const handlePreview = async () => {
    try {
      const result = await previewMutation.mutateAsync({
        gradeId,
        constraints,
      })
      setPreview(result)
      setStep('preview')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Preview failed'
      toast.error(message)
    }
  }

  const handleCommit = async () => {
    if (!preview) return

    try {
      const result = await commitMutation.mutateAsync({
        gradeId,
        payload: {
          assignments: preview.assignments.map((a) => ({
            enrollment_id: a.enrollment_id,
            section_id: a.section_id,
          })),
        },
      })
      toast.success(`${result.updated} students allocated successfully`)
      setStep('done')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Commit failed'
      toast.error(message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Student Allocation — {gradeName}
          </h2>
          <p className="text-sm text-gray-500">
            Distribute unassigned students across sections
          </p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 text-sm">
        <StepBadge label="1. Pool" active={step === 'pool'} done={step === 'preview' || step === 'done'} />
        <span className="text-gray-300">→</span>
        <StepBadge label="2. Preview" active={step === 'preview'} done={step === 'done'} />
        <span className="text-gray-300">→</span>
        <StepBadge label="3. Committed" active={step === 'done'} done={false} />
      </div>

      {/* Step Content */}
      {step === 'pool' && (
        <PoolStep
          poolData={poolData}
          isLoading={poolLoading}
          constraints={constraints}
          onConstraintsChange={setConstraints}
          onPreview={handlePreview}
          isPreviewing={previewMutation.isPending}
        />
      )}

      {step === 'preview' && preview && (
        <PreviewStep
          preview={preview}
          onBack={() => setStep('pool')}
          onCommit={handleCommit}
          isCommitting={commitMutation.isPending}
        />
      )}

      {step === 'done' && (
        <DoneStep
          updatedCount={commitMutation.data?.updated ?? 0}
          onClose={onClose}
        />
      )}
    </div>
  )
}

/* ─── Sub-components ─────────────────────────────────────────────── */

function StepBadge({ label, active, done }: { label: string; active: boolean; done: boolean }) {
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-medium ${
        active
          ? 'bg-blue-100 text-blue-700'
          : done
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-500'
      }`}
    >
      {done ? '✓ ' : ''}{label}
    </span>
  )
}

function PoolStep({
  poolData,
  isLoading,
  constraints,
  onConstraintsChange,
  onPreview,
  isPreviewing,
}: {
  poolData: { count: number; students: { id: string; first_name: string; last_name: string; gender: string; roll_number: string }[] } | undefined
  isLoading: boolean
  constraints: AllocationConstraints
  onConstraintsChange: (c: AllocationConstraints) => void
  onPreview: () => void
  isPreviewing: boolean
}) {
  if (isLoading) {
    return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
  }

  const students = poolData?.students ?? []

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <UserCheck className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <h3 className="text-lg font-medium text-gray-900">All students assigned</h3>
        <p className="text-sm text-gray-500 mt-1">No unassigned students in this grade&apos;s pool.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-2xl font-bold">{students.length}</p>
              <p className="text-sm text-gray-500">In Pool</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-pink-600" />
            <div>
              <p className="text-2xl font-bold">{students.filter(s => s.gender === 'female').length}</p>
              <p className="text-sm text-gray-500">Female</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-2xl font-bold">{students.filter(s => s.gender === 'male').length}</p>
              <p className="text-sm text-gray-500">Male</p>
            </div>
          </div>
        </div>
      </div>

      {/* Constraints */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Allocation Options</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Sort By</label>
            <select
              value={constraints.sort_by}
              onChange={(e) => onConstraintsChange({ ...constraints, sort_by: e.target.value as AllocationConstraints['sort_by'] })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            >
              <option value="roll_number">Roll Number</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="random">Random</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Gender Mode</label>
            <select
              value={constraints.gender_mode}
              onChange={(e) => onConstraintsChange({ ...constraints, gender_mode: e.target.value as AllocationConstraints['gender_mode'] })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            >
              <option value="none">No Constraint</option>
              <option value="balanced">Balanced</option>
            </select>
          </div>
        </div>
      </div>

      {/* Student list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="max-h-64 overflow-y-auto">
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Roll</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Name</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Gender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-600">{s.roll_number || '—'}</td>
                  <td className="px-4 py-2 font-medium text-gray-900">{s.first_name} {s.last_name}</td>
                  <td className="px-4 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      s.gender === 'female' ? 'bg-pink-100 text-pink-700' :
                      s.gender === 'male' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {s.gender}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      </div>

      {/* Action */}
      <button
        onClick={onPreview}
        disabled={isPreviewing}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
      >
        {isPreviewing ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
        ) : (
          <Shuffle className="w-4 h-4" />
        )}
        {isPreviewing ? 'Generating Preview...' : 'Preview Allocation'}
      </button>
    </div>
  )
}

function PreviewStep({
  preview,
  onBack,
  onCommit,
  isCommitting,
}: {
  preview: AllocationPreviewResponse
  onBack: () => void
  onCommit: () => void
  isCommitting: boolean
}) {
  return (
    <div className="space-y-4">
      {/* Warnings */}
      {preview.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="text-sm text-amber-800">
              {preview.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-green-50 rounded-lg border border-green-200 p-4 flex items-center gap-3">
          <UserCheck className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-2xl font-bold text-green-700">{preview.statistics.total_assigned}</p>
            <p className="text-sm text-green-600">To Be Assigned</p>
          </div>
        </div>
        <div className="bg-red-50 rounded-lg border border-red-200 p-4 flex items-center gap-3">
          <UserX className="w-5 h-5 text-red-500" />
          <div>
            <p className="text-2xl font-bold text-red-600">{preview.statistics.total_unassigned}</p>
            <p className="text-sm text-red-500">Unassigned (no capacity)</p>
          </div>
        </div>
      </div>

      {/* Section breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-gray-500" />
          <h3 className="text-sm font-semibold text-gray-700">Section Breakdown</h3>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Section</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Current</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">+New</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Total</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Capacity</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">Fill %</th>
              <th className="px-4 py-2 text-center text-xs font-medium text-gray-500">M/F/O</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {preview.statistics.sections.map((stat) => (
              <tr key={stat.section_id}>
                <td className="px-4 py-2 font-medium text-gray-900">{stat.section_name}</td>
                <td className="px-4 py-2 text-center text-gray-600">{stat.current_strength}</td>
                <td className="px-4 py-2 text-center text-green-600 font-medium">+{stat.new_assignments}</td>
                <td className="px-4 py-2 text-center font-medium text-gray-900">{stat.total_after}</td>
                <td className="px-4 py-2 text-center text-gray-500">{stat.capacity || '∞'}</td>
                <td className="px-4 py-2 text-center">
                  <span className={`text-xs font-medium ${
                    stat.fill_pct >= 90 ? 'text-red-600' :
                    stat.fill_pct >= 70 ? 'text-amber-600' :
                    'text-green-600'
                  }`}>
                    {stat.fill_pct.toFixed(0)}%
                  </span>
                </td>
                <td className="px-4 py-2 text-center text-xs text-gray-500">
                  {stat.male}/{stat.female}/{stat.other}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {/* Unassigned list */}
      {preview.unassigned.length > 0 && (
        <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-red-200 bg-red-50">
            <h3 className="text-sm font-semibold text-red-700">
              Unassigned Students ({preview.unassigned.length})
            </h3>
          </div>
          <div className="p-4 space-y-1 max-h-32 overflow-y-auto">
            {preview.unassigned.map((u) => (
              <p key={u.student_id} className="text-sm text-gray-600">
                {u.student_name} — <span className="text-red-500">{u.reason}</span>
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={onCommit}
          disabled={isCommitting || preview.assignments.length === 0}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          {isCommitting ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          {isCommitting ? 'Committing...' : `Commit ${preview.assignments.length} Assignments`}
        </button>
      </div>
    </div>
  )
}

function DoneStep({ updatedCount, onClose }: { updatedCount: number; onClose: () => void }) {
  return (
    <div className="bg-white rounded-xl border border-green-200 p-8 text-center">
      <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
      <h3 className="text-xl font-bold text-gray-900 mb-2">Allocation Complete</h3>
      <p className="text-gray-600 mb-6">
        {updatedCount} student{updatedCount !== 1 ? 's' : ''} allocated to sections.
      </p>
      <button
        onClick={onClose}
        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
      >
        Back to Grades
      </button>
    </div>
  )
}
