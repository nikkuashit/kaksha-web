/**
 * SeatingGrid - BookMyShow-style interactive seating grid
 */

import type { Desk, SeatingAssignment } from '../../../services/api/academicsApi'
import { DeskCell } from './DeskCell'

interface SeatingGridProps {
  desks: Desk[]
  assignments: SeatingAssignment[]
  rows: number
  columns: number
  swapSource: string | null
  onSwapClick: (assignmentId: string) => void
  onEmptySlotClick: (deskId: string, position: number) => void
  onUnassign: (assignmentId: string) => void
  onDrop: (deskId: string, position: number, studentId: string) => void
}

export function SeatingGrid({
  desks,
  assignments,
  rows,
  columns,
  swapSource,
  onSwapClick,
  onEmptySlotClick,
  onUnassign,
  onDrop,
}: SeatingGridProps) {
  // Build lookup maps
  const deskMap = new Map<string, Desk>()
  const deskByPos = new Map<string, Desk>()
  for (const desk of desks) {
    deskMap.set(desk.id, desk)
    deskByPos.set(`${desk.row}-${desk.column}`, desk)
  }

  const assignmentsByDesk = new Map<string, SeatingAssignment[]>()
  for (const a of assignments) {
    const key = a.desk
    if (!assignmentsByDesk.has(key)) {
      assignmentsByDesk.set(key, [])
    }
    assignmentsByDesk.get(key)!.push(a)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 overflow-x-auto">
      {/* Blackboard */}
      <div className="flex justify-center mb-6">
        <div className="bg-green-800 text-white text-sm font-medium px-12 py-2 rounded-lg shadow-inner">
          BLACKBOARD
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 text-xs text-gray-500 justify-center">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-green-100 border border-green-300" />
          Filled
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" />
          Partial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-50 border border-gray-200" />
          Empty
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-800" />
          Aisle
        </span>
      </div>

      {/* Grid with row/col labels */}
      <div className="flex justify-center">
        <div>
          {/* Column headers */}
          <div
            className="grid gap-3 mb-1"
            style={{
              gridTemplateColumns: `24px repeat(${columns}, minmax(100px, 1fr))`,
              maxWidth: `${24 + columns * 130}px`,
            }}
          >
            <div /> {/* spacer for row label */}
            {Array.from({ length: columns }, (_, c) => (
              <div key={c} className="text-center text-[10px] font-medium text-gray-400">
                C{c + 1}
              </div>
            ))}
          </div>

          {/* Rows with row labels */}
          {Array.from({ length: rows }, (_, r) => (
            <div
              key={r}
              className="grid gap-3 mb-3"
              style={{
                gridTemplateColumns: `24px repeat(${columns}, minmax(100px, 1fr))`,
                maxWidth: `${24 + columns * 130}px`,
              }}
            >
              {/* Row label */}
              <div className="flex items-center justify-center text-[10px] font-medium text-gray-400">
                R{r + 1}
              </div>
              {Array.from({ length: columns }, (_, c) => {
                const desk = deskByPos.get(`${r}-${c}`)
                if (!desk) {
                  return <div key={`${r}-${c}`} className="h-20" />
                }

                const deskAssignments = assignmentsByDesk.get(desk.id) || []

                return (
                  <DeskCell
                    key={desk.id}
                    desk={desk}
                    assignments={deskAssignments}
                    swapSource={swapSource}
                    onSwapClick={onSwapClick}
                    onEmptySlotClick={onEmptySlotClick}
                    onUnassign={onUnassign}
                    onDrop={onDrop}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="mt-4 text-center text-xs text-gray-400">
        {rows} rows × {columns} columns · {assignments.length} students seated
      </div>
    </div>
  )
}
