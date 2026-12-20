/**
 * SectionFeesTab - View fee structures and student fee status for a section
 * Shows grade-level fee structures and per-student fee assignments with bulk assign
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import {
  CreditCard,
  IndianRupee,
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Section } from '../../../services/api/academicsApi'
import { academicsService } from '../../../services/api/academicsApi'
import { useFeeStructures, useStudentFees, useBulkAssignFees } from '../../../hooks/useFees'
import type { FeeStructureListItem, StudentFeeListItem } from '../../../types/fees.types'
import { useQuery } from '@tanstack/react-query'

interface SectionFeesTabProps {
  section: Section
}

export function SectionFeesTab({ section }: SectionFeesTabProps) {
  const [statusFilter, setStatusFilter] = useState('')
  const [bulkAssignStructure, setBulkAssignStructure] = useState<FeeStructureListItem | null>(null)
  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [showBulkForm, setShowBulkForm] = useState(false)

  // Fetch fee structures for this grade
  const { data: structuresData, isLoading: structuresLoading } = useFeeStructures({
    grade: section.grade,
    is_active: true,
  })

  // Fetch student fees for this section
  const { data: feesData, isLoading: feesLoading } = useStudentFees({
    section: section.id,
    ...(statusFilter ? { status: statusFilter as 'pending' | 'partial' | 'paid' | 'overdue' | 'waived' | 'cancelled' } : {}),
  })

  // Fetch students in section for bulk assign
  const { data: students } = useQuery({
    queryKey: ['section-students', section.id],
    queryFn: () => academicsService.getStudentsBySection(section.id),
    enabled: showBulkForm,
  })

  const bulkAssignMutation = useBulkAssignFees()

  const structures = structuresData?.results ?? []
  const studentFees = feesData?.results ?? []

  // Compute summary stats
  const totalPending = studentFees.filter((f) => f.status === 'pending' || f.status === 'partial').length
  const totalOverdue = studentFees.filter((f) => f.is_overdue).length
  const totalPaid = studentFees.filter((f) => f.status === 'paid').length
  const totalAmount = studentFees.reduce((sum, f) => sum + Number(f.final_amount) + Number(f.late_fee_amount ?? 0), 0)
  const collectedAmount = studentFees.reduce((sum, f) => sum + Number(f.paid_amount), 0)

  const handleBulkAssign = async () => {
    if (!bulkAssignStructure || !periodStart || !periodEnd || !dueDate) {
      toast.error('Please fill all required fields')
      return
    }
    if (!students || students.length === 0) {
      toast.error('No students in this section')
      return
    }

    try {
      const result = await bulkAssignMutation.mutateAsync({
        fee_structure_id: bulkAssignStructure.id,
        student_ids: students.map((s) => s.id),
        period_start: periodStart,
        period_end: periodEnd,
        due_date: dueDate,
      })
      toast.success(`Fees assigned to ${result.created_count} students`)
      if (result.errors?.length > 0) {
        toast.warning(`${result.errors.length} students had errors`)
      }
      setShowBulkForm(false)
      setBulkAssignStructure(null)
      setPeriodStart('')
      setPeriodEnd('')
      setDueDate('')
    } catch {
      toast.error('Failed to assign fees')
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(intlLocale(), { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
  }

  const getStatusBadge = (fee: StudentFeeListItem) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-700',
      partial: 'bg-blue-100 text-blue-700',
      paid: 'bg-green-100 text-green-700',
      overdue: 'bg-red-100 text-red-700',
      waived: 'bg-gray-100 text-gray-600',
      cancelled: 'bg-gray-100 text-gray-400',
    }
    const status = fee.is_overdue ? 'overdue' : fee.status
    return (
      <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full ${styles[status] || styles.pending}`}>
        {fee.is_overdue ? 'Overdue' : fee.status_display}
      </span>
    )
  }

  if (structuresLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          icon={<Clock className="h-5 w-5 text-amber-500" />}
          label="Pending"
          value={totalPending.toString()}
          color="amber"
        />
        <SummaryCard
          icon={<AlertTriangle className="h-5 w-5 text-red-500" />}
          label="Overdue"
          value={totalOverdue.toString()}
          color="red"
        />
        <SummaryCard
          icon={<CheckCircle className="h-5 w-5 text-green-500" />}
          label="Paid"
          value={totalPaid.toString()}
          color="green"
        />
        <SummaryCard
          icon={<IndianRupee className="h-5 w-5 text-blue-500" />}
          label="Collected"
          value={`${formatCurrency(collectedAmount)} / ${formatCurrency(totalAmount)}`}
          color="blue"
        />
      </div>

      {/* Fee Structures */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-semibold text-gray-900">Grade Fee Structures</h3>
          </div>
          <button
            onClick={() => setShowBulkForm(!showBulkForm)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100"
          >
            <Users className="h-4 w-4" />
            Bulk Assign
            {showBulkForm ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {/* Bulk Assign Form */}
        {showBulkForm && (
          <div className="px-6 py-4 border-b border-gray-100 bg-emerald-50/50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Fee Structure</label>
                <select
                  value={bulkAssignStructure?.id ?? ''}
                  onChange={(e) => setBulkAssignStructure(structures.find((s) => s.id === e.target.value) ?? null)}
                  className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
                >
                  <option value="">Select...</option>
                  {structures.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatCurrency(s.amount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Period Start</label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Period End</label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                This will assign the selected fee to all {section.student_count} students in this section.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowBulkForm(false)}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkAssign}
                  disabled={bulkAssignMutation.isPending || !bulkAssignStructure}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700 disabled:opacity-50"
                >
                  {bulkAssignMutation.isPending ? 'Assigning...' : `Assign to ${section.student_count} Students`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Structures List */}
        {structures.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <CreditCard className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No fee structures configured for {section.grade_name}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {structures.map((structure) => (
              <div key={structure.id} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                <div>
                  <p className="text-sm font-medium text-gray-900">{structure.name}</p>
                  <p className="text-xs text-gray-500">
                    {structure.category_name} &middot; {structure.frequency_display}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">{formatCurrency(structure.amount)}</p>
                  <p className="text-xs text-gray-500">{structure.student_count} assigned</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student Fee Status */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Student Fee Status</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>

        {feesLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
          </div>
        ) : studentFees.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-gray-500">No fee records found for this section</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Fee</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Paid</th>
                  <th className="px-6 py-3">Balance</th>
                  <th className="px-6 py-3">Due Date</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {studentFees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{fee.student_name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{fee.fee_name}</td>
                    <td className="px-6 py-3 text-sm text-gray-900">{formatCurrency(fee.final_amount)}</td>
                    <td className="px-6 py-3 text-sm text-green-600">{formatCurrency(fee.paid_amount)}</td>
                    <td className="px-6 py-3 text-sm font-medium text-gray-900">{formatCurrency(fee.balance_due)}</td>
                    <td className="px-6 py-3 text-sm text-gray-500">
                      {new Date(fee.due_date).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short' })}
                    </td>
                    <td className="px-6 py-3">{getStatusBadge(fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function SummaryCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: string
}) {
  const bgMap: Record<string, string> = {
    amber: 'bg-amber-50 border-amber-200',
    red: 'bg-red-50 border-red-200',
    green: 'bg-green-50 border-green-200',
    blue: 'bg-blue-50 border-blue-200',
  }
  return (
    <div className={`rounded-xl border p-4 ${bgMap[color] || 'bg-gray-50 border-gray-200'}`}>
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-xs font-medium text-gray-600">{label}</span>
      </div>
      <p className="text-lg font-bold text-gray-900">{value}</p>
    </div>
  )
}
