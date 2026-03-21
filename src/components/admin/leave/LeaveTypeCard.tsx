/**
 * LeaveTypeCard - Card component for displaying leave type
 */

import { Edit, Trash2 } from 'lucide-react'
import { StatusBadge } from '../../shared'
import type { LeaveType } from '../../../types/hr.types'

interface LeaveTypeCardProps {
  leaveType: LeaveType
  onEdit: (leaveType: LeaveType) => void
  onDelete: (leaveType: LeaveType) => void
}

export function LeaveTypeCard({ leaveType, onEdit, onDelete }: LeaveTypeCardProps) {
  return (
    <div className="bg-white rounded-lg border border-border p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-4 h-4 rounded-full"
            style={{ backgroundColor: leaveType.color }}
          />
          <div>
            <h3 className="font-medium text-foreground">{leaveType.name}</h3>
            <p className="text-xs text-muted-foreground">{leaveType.code}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(leaveType)}
            className="p-1.5 hover:bg-muted rounded transition-colors"
          >
            <Edit className="w-4 h-4 text-muted-foreground" />
          </button>
          <button
            onClick={() => onDelete(leaveType)}
            className="p-1.5 hover:bg-destructive/10 rounded transition-colors"
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </button>
        </div>
      </div>

      {leaveType.description && (
        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
          {leaveType.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge variant={leaveType.is_paid ? 'success' : 'default'} size="sm">
          {leaveType.is_paid ? 'Paid' : 'Unpaid'}
        </StatusBadge>
        {leaveType.requires_document && (
          <StatusBadge variant="warning" size="sm">
            Document Required
          </StatusBadge>
        )}
        {!leaveType.is_applyable && (
          <StatusBadge variant="warning" size="sm">
            Calendar Only
          </StatusBadge>
        )}
        <StatusBadge variant={leaveType.is_active ? 'info' : 'default'} size="sm">
          {leaveType.is_active ? 'Active' : 'Inactive'}
        </StatusBadge>
      </div>
    </div>
  )
}
