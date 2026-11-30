/**
 * DeskCell - Single desk in the seating grid
 * Supports: swap mode, click-to-assign, unassign, drag-and-drop
 * Shows: student photo/initials, roll number, gender indicator, desk capacity badge
 */

import { X } from 'lucide-react'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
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

/** Small colored dot for gender */
function GenderDot({ gender }: { gender?: string }) {
  if (!gender || gender === 'other') return null
  const color = gender === 'female' ? 'bg-pink-400' : 'bg-blue-400'
  return <span className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${color}`} />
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
      <div
        className="h-20 rounded-lg bg-gray-100 border border-gray-200 border-dashed flex items-center justify-center"
        aria-label="Aisle"
      >
        <span className="text-[10px] text-gray-400 select-none">Aisle</span>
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
      onDrop(desk.id, position, assignmentId)
    }
  }

  return (
    <div
      className={`rounded-lg border-2 p-2 min-h-[5rem] ${bgClass} transition-colors`}
      role="group"
      aria-label={`Desk ${desk.label || `R${desk.row + 1}C${desk.column + 1}`}: ${filled}/${desk.capacity} occupied`}
    >
      {/* Desk label + capacity badge */}
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[10px] text-gray-400 font-medium">
          {desk.label || `R${desk.row + 1}C${desk.column + 1}`}
        </span>
        <span className={`text-[9px] px-1 py-px rounded-full font-medium ${
          isFullyFilled
            ? 'bg-green-200 text-green-800'
            : isPartial
              ? 'bg-amber-200 text-amber-800'
              : 'bg-gray-200 text-gray-600'
        }`}>
          {filled}/{desk.capacity}
        </span>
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
            const gender = assignment.student_info.gender

            return (
              <div key={i} className="flex-1 min-w-[28px] max-w-[60px] relative group">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => onSwapClick(assignment.id)}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/assignment-id', assignment.id)
                        e.dataTransfer.setData('text/student-id', assignment.student_info.id)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      aria-label={`${fullName}, Roll ${assignment.student_info.roll_number}. Click to swap.`}
                      className={`w-full h-10 rounded flex flex-col items-center justify-center text-[10px] font-medium transition-all cursor-pointer relative
                        ${isSwapSource
                          ? 'bg-blue-600 text-white ring-2 ring-blue-400 ring-offset-1 scale-105'
                          : 'bg-white border border-gray-200 text-gray-700 hover:border-blue-400 hover:shadow-sm'
                        }`}
                    >
                      <GenderDot gender={gender} />
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt=""
                          className="w-6 h-6 rounded-full object-cover"
                        />
                      ) : (
                        <span className="font-bold text-[11px] leading-none">{initials}</span>
                      )}
                      <span className={`text-[8px] truncate max-w-full px-0.5 leading-none mt-0.5 ${isSwapSource ? 'text-blue-200' : 'text-gray-400'}`}>
                        {assignment.student_info.roll_number}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    <p className="font-medium">{fullName}</p>
                    <p className="text-gray-400">Roll: {assignment.student_info.roll_number}{gender ? ` · ${gender}` : ''}</p>
                    <p className="text-gray-400 mt-0.5">Click to swap · Drag to move</p>
                  </TooltipContent>
                </Tooltip>
                {/* Unassign button */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onUnassign(assignment.id)
                      }}
                      aria-label={`Remove ${fullName} from seat`}
                      className="absolute -top-1.5 -right-1.5 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors shadow-sm"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Remove from seat</TooltipContent>
                </Tooltip>
              </div>
            )
          }

          return (
            <Tooltip key={i}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onEmptySlotClick(desk.id, position)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, position)}
                  aria-label={`Empty seat at ${desk.label || `R${desk.row + 1}C${desk.column + 1}`} position ${position}. Click or drop to assign.`}
                  className="flex-1 min-w-[28px] max-w-[60px] h-10 rounded border-2 border-dashed border-gray-300 flex items-center justify-center hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer"
                >
                  <span className="text-[9px] text-gray-300 select-none">+</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Drop student here or click to assign
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}
