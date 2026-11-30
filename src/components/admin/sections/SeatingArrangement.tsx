/**
 * SeatingArrangement - Seating tab content with toolbar, grid, and unassigned panel
 * Supports: auto-assign, clear, swap, single assign, unassign, move, drag-and-drop
 */

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2, LayoutGrid, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import type { Section, SectionSeatingResponse, Desk, AutoAssignConstraints } from '../../../services/api/academicsApi'
import { SeatingGrid } from './SeatingGrid'
import { UnassignedPanel } from './UnassignedPanel'
import { RoomLayoutPicker } from './RoomLayoutPicker'
import { RoomLayoutModal } from './RoomLayoutModal'
import { AutoAssignOptions } from './AutoAssignOptions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

interface SeatingArrangementProps {
  section: Section
  seatingData: SectionSeatingResponse | null
  isLoading: boolean
  onRefresh: () => void
}

/** Cap warning toasts to MAX_WARNINGS; collapse extras into a summary */
const MAX_WARNINGS = 3

export function SeatingArrangement({ section, seatingData, isLoading, onRefresh }: SeatingArrangementProps) {
  const [showLayoutModal, setShowLayoutModal] = useState(false)
  const [swapSource, setSwapSource] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const roomLayout = seatingData?.room_layout
  const assignments = seatingData?.seating_assignments || []
  const unassigned = seatingData?.unassigned_students || []
  const desks: Desk[] = roomLayout?.desks || []
  const totalSeats = desks.filter((d) => d.is_active).reduce((sum, d) => sum + d.capacity, 0)

  // --- Mutations ---

  const autoAssignMutation = useMutation({
    mutationFn: (constraints?: AutoAssignConstraints) =>
      academicsService.autoAssignSeating(section.id, constraints),
    onSuccess: (data) => {
      toast.success(data.message)
      if (data.unassigned_count > 0) {
        toast.info(`${data.unassigned_count} student${data.unassigned_count > 1 ? 's' : ''} could not be assigned (not enough seats)`)
      }
      // Cap warnings — show first MAX_WARNINGS, then summarize the rest
      const warnings = data.warnings || []
      if (warnings.length <= MAX_WARNINGS) {
        warnings.forEach((w: string) => toast.warning(w))
      } else {
        warnings.slice(0, MAX_WARNINGS).forEach((w: string) => toast.warning(w))
        toast.warning(`...and ${warnings.length - MAX_WARNINGS} more warning${warnings.length - MAX_WARNINGS > 1 ? 's' : ''}`)
      }
      onRefresh()
    },
    onError: (err: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'Failed to auto-assign')
    },
  })

  const clearMutation = useMutation({
    mutationFn: () => academicsService.clearSeating(section.id),
    onSuccess: (data) => {
      toast.success(data.message)
      onRefresh()
    },
    onError: () => {
      toast.error('Failed to clear seating')
    },
  })

  const swapMutation = useMutation({
    mutationFn: ({ id1, id2 }: { id1: string; id2: string }) =>
      academicsService.swapSeats(id1, id2),
    onSuccess: (data) => {
      toast.success(data.message)
      setSwapSource(null)
      onRefresh()
    },
    onError: () => {
      toast.error('Failed to swap seats')
    },
  })

  const assignMutation = useMutation({
    mutationFn: (params: { studentId: string; deskId: string; position: number }) =>
      academicsService.assignStudentToSeat(section.id, params.studentId, params.deskId, params.position),
    onSuccess: () => {
      onRefresh()
    },
    onError: (err: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'Failed to assign student')
    },
  })

  const unassignMutation = useMutation({
    mutationFn: (assignmentId: string) => academicsService.unassignStudent(assignmentId),
    onSuccess: () => {
      onRefresh()
    },
    onError: () => {
      toast.error('Failed to unassign student')
    },
  })

  const moveMutation = useMutation({
    mutationFn: (params: { assignmentId: string; deskId: string; position: number }) =>
      academicsService.moveStudent(params.assignmentId, params.deskId, params.position),
    onSuccess: () => {
      onRefresh()
    },
    onError: (err: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'Failed to move student')
    },
  })

  // --- Handlers ---

  const handleLayoutAssigned = () => {
    queryClient.invalidateQueries({ queryKey: ['section', section.id] })
    onRefresh()
  }

  const handleSwapClick = (assignmentId: string) => {
    if (!swapSource) {
      setSwapSource(assignmentId)
      toast.info('Click another student to swap seats')
    } else if (swapSource === assignmentId) {
      setSwapSource(null)
    } else {
      swapMutation.mutate({ id1: swapSource, id2: assignmentId })
    }
  }

  const handleEmptySlotClick = (deskId: string, position: number) => {
    // If only one unassigned student, auto-assign them
    if (unassigned.length === 1) {
      assignMutation.mutate({ studentId: unassigned[0].id, deskId, position })
      return
    }
    if (unassigned.length === 0) {
      toast.info('No unassigned students available')
      return
    }
    toast.info('Drag a student here or use the arrow button in the Unassigned panel')
  }

  const handleUnassign = (assignmentId: string) => {
    unassignMutation.mutate(assignmentId)
  }

  const handleDrop = (deskId: string, position: number, dataId: string) => {
    // Check if this is an existing assignment being moved (assignment ID)
    const existingAssignment = assignments.find((a) => a.id === dataId)
    if (existingAssignment) {
      moveMutation.mutate({ assignmentId: dataId, deskId, position })
      return
    }
    // Check if it's a student ID from unassigned panel or from another desk's student
    const isUnassignedStudent = unassigned.some((s) => s.id === dataId)
    if (isUnassignedStudent) {
      assignMutation.mutate({ studentId: dataId, deskId, position })
      return
    }
    // Could be student_info.id from an assigned student being dragged
    const assignmentByStudentId = assignments.find((a) => a.student_info.id === dataId)
    if (assignmentByStudentId) {
      moveMutation.mutate({ assignmentId: assignmentByStudentId.id, deskId, position })
      return
    }
    toast.error('Could not identify the student to assign')
  }

  const handleAssignToSeat = (studentId: string, row: number, col: number) => {
    // Find the desk at the given row/col
    const desk = desks.find((d) => d.row === row && d.column === col)
    if (!desk) {
      toast.error(`No desk at Row ${row + 1}, Column ${col + 1}`)
      return
    }
    if (!desk.is_active) {
      toast.error('That position is an aisle (inactive desk)')
      return
    }
    // Find the first empty position in the desk
    const deskAssignments = assignments.filter((a) => a.desk === desk.id)
    const occupiedPositions = new Set(deskAssignments.map((a) => a.position))
    let emptyPosition: number | null = null
    for (let p = 1; p <= desk.capacity; p++) {
      if (!occupiedPositions.has(p)) {
        emptyPosition = p
        break
      }
    }
    if (emptyPosition === null) {
      toast.error(`Desk at R${row + 1}C${col + 1} is full (capacity: ${desk.capacity})`)
      return
    }
    assignMutation.mutate({ studentId, deskId: desk.id, position: emptyPosition })
  }

  // --- Render ---

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-gray-200 p-4">
        <RoomLayoutPicker
          section={section}
          onLayoutChanged={handleLayoutAssigned}
          onCreateNew={() => setShowLayoutModal(true)}
        />

        <div className="h-6 w-px bg-gray-200" />

        <AutoAssignOptions
          disabled={!roomLayout}
          isPending={autoAssignMutation.isPending}
          onAssign={(constraints) => autoAssignMutation.mutate(constraints)}
        />

        {/* Clear All with AlertDialog instead of native confirm() */}
        <AlertDialog>
          <Tooltip>
            <TooltipTrigger asChild>
              <AlertDialogTrigger asChild>
                <button
                  disabled={!roomLayout || assignments.length === 0 || clearMutation.isPending}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear All
                </button>
              </AlertDialogTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              Remove all seating assignments
            </TooltipContent>
          </Tooltip>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Clear All Seating?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This will remove all {assignments.length} seating assignment{assignments.length !== 1 ? 's' : ''}.
                Students will be moved back to the unassigned list. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => clearMutation.mutate()}
              >
                Clear All Seats
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {swapSource && (
          <button
            onClick={() => setSwapSource(null)}
            className="ml-auto flex items-center gap-2 px-3 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors animate-pulse"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Swapping... Click to cancel
          </button>
        )}

        {roomLayout && (
          <div className="ml-auto flex items-center gap-3 text-xs text-gray-500">
            <span>{roomLayout.name}</span>
            <span className="text-gray-300">|</span>
            <span>{roomLayout.rows}×{roomLayout.columns}</span>
            <span className="text-gray-300">|</span>
            <span className="tabular-nums">
              <span className="font-medium text-gray-700">{assignments.length}</span>
              /{totalSeats} seated
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      {!roomLayout ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <LayoutGrid className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Room Layout</h3>
          <p className="text-sm text-gray-500 mb-4">
            Assign a room layout to this section to manage seating arrangements
          </p>
        </div>
      ) : (
        <div className="flex gap-4">
          <div className="flex-1 min-w-0">
            <SeatingGrid
              desks={desks}
              assignments={assignments}
              rows={roomLayout.rows}
              columns={roomLayout.columns}
              swapSource={swapSource}
              onSwapClick={handleSwapClick}
              onEmptySlotClick={handleEmptySlotClick}
              onUnassign={handleUnassign}
              onDrop={handleDrop}
            />
          </div>
          <div className="w-72 shrink-0">
            <UnassignedPanel
              students={unassigned}
              maxRow={roomLayout.rows}
              maxCol={roomLayout.columns}
              onAssignToSeat={handleAssignToSeat}
            />
          </div>
        </div>
      )}

      {/* Room Layout Modal */}
      {showLayoutModal && (
        <RoomLayoutModal
          onClose={() => setShowLayoutModal(false)}
          onCreated={(layout) => {
            setShowLayoutModal(false)
            // Assign the new layout to section
            academicsService.updateSection(section.id, { room_layout: layout.id }).then(() => {
              handleLayoutAssigned()
            })
          }}
        />
      )}
    </div>
  )
}
