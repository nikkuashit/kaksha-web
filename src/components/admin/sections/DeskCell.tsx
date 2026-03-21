/**
 * DeskCell - Single desk in the seating grid
 * Supports: swap mode, click-to-assign, unassign, drag-and-drop
 */

import { X } from 'lucide-react'
import type { Desk, SeatingAssignment } from '../../../services/api/academicsApi'

interface DeskCellProps {
  desk: Desk
  assignments: SeatingAssignment[]
  swapSource: string | null
  onSwapClick: (assignmentId: string) => void
  onEmptySlotClick: (deskId: string, position: number) => void
  onUnassign: (assignmentId: string) => void
  onDrop: (deskId: string, position: number, studentId: string) => void
}

export function DeskCell({
  desk,
  assignments,
  swapSource,
  onSwapClick,
  onEmptySlotClick,
  onUnassign,
  onDrop,
}: DeskCellProps) {
  if (!desk.is_active) {
    return (
      <div className="h-20 rounded-lg bg-gray-800/10 border border-gray-300 border-dashed flex items-center justify-center">
        <span className="text-xs text-gray-400">Aisle</span>
      </div>
    )
  }

  const filled = assignments.length
  const isFullyFilled = filled === desk.capacity
  const isPartial = filled > 0 && !isFullyFilled

  const bgClass = isFullyFilled
    ? 'bg-green-50 border-green-300'
    : isPartial
      ? 'bg-amber-50 border-amber-300'
      : 'bg-gray-50 border-gray-200'

  const sorted = [...assignments].sort((a, b) => a.position - b.position)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent, position: number) => {
    e.preventDefault()
    const studentId = e.dataTransfer.getData('text/student-id')
    const assignmentId = e.dataTransfer.getData('text/assignment-id')
    if (studentId) {
      onDrop(desk.id, position, studentId)
    } else if (assignmentId) {
      // Moving existing student (drag from another desk)
      onDrop(desk.id, position, assignmentId)
    }
  }

  return (
    <div className={`rounded-lg border-2 p-2 min-h-[5rem] ${bgClass} transition-colors`}>
      {/* Desk label */}
      <div className="text-[10px] text-gray-400 text-center mb-1">
        {desk.label || `R${desk.row + 1}C${desk.column + 1}`}
      </div>

      {/* Student slots */}
      <div className="flex gap-1 justify-center">
        {Array.from({ length: desk.capacity }, (_, i) => {
          const position = i + 1
          const assignment = sorted.find((a) => a.position === position)

          if (assignment) {
            const initials =
              (assignment.student_info.first_name[0] || '') +
              (assignment.student_info.last_name[0] || '')
            const isSwapSource = swapSource === assignment.id
            const fullName = `${assignment.student_info.first_name} ${assignment.student_info.last_name}`
            const photoUrl = assignment.student_info.photo_url

            return (
              <div key={i} className="flex-1 min-w-[28px] max-w-[60px] relative group">
                <button
                  onClick={() => onSwapClick(assignment.id)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/assignment-id', assignment.id)
                    e.dataTransfer.setData('text/student-id', assignment.student_info.id)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  title={`${fullName} (Roll: ${assignment.student_info.roll_number})`}
                  className={`w-full h-10 rounded flex flex-col items-center justify-center text-[10px] font-medium transition-all cursor-pointer
                    ${isSwapSource
                      ? 'bg-blue-600 text-white ring-2 ring-blue-400 ring-offset-1 scale-105'
                      : 'bg-white border border-gray-200 text-gray-700 hover:border-blue-400 hover:shadow-sm'
                    }`}
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={fullName}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="font-bold text-[11px] leading-none">{initials}</span>
                  )}
                  <span className={`text-[8px] truncate max-w-full px-0.5 leading-none mt-0.5 ${isSwapSource ? 'text-blue-200' : 'text-gray-400'}`}>
                    {assignment.student_info.roll_number}
                  </span>
                </button>
                {/* Unassign button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onUnassign(assignment.id)
                  }}
                  title="Remove from seat"
                  className="absolute -top-1.5 -right-1.5 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            )
          }

          return (
            <button
              key={i}
              onClick={() => onEmptySlotClick(desk.id, position)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, position)}
              className="flex-1 min-w-[28px] max-w-[60px] h-10 rounded border-2 border-dashed border-gray-300 flex items-center justify-center hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer"
              title={`Assign student to R${desk.row + 1}C${desk.column + 1} Position ${position}`}
            >
              <span className="text-[9px] text-gray-300">+</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
