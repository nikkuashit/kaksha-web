/**
 * SeatingGrid - BookMyShow-style interactive seating grid
 * Shows: blackboard, legend (desk states + gender), grid with row/col headers, summary footer
 */

import { useMemo } from 'react'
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
  const deskByPos = new Map<string, Desk>()
  for (const desk of desks) {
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

  // Compute stats for the summary footer
  const stats = useMemo(() => {
    const activeDesks = desks.filter((d) => d.is_active)
    const totalSeats = activeDesks.reduce((sum, d) => sum + d.capacity, 0)
    const seated = assignments.length
    const occupancyPct = totalSeats > 0 ? Math.round((seated / totalSeats) * 100) : 0

    let maleCount = 0
    let femaleCount = 0
    for (const a of assignments) {
      if (a.student_info.gender === 'male') maleCount++
      else if (a.student_info.gender === 'female') femaleCount++
    }

    return { totalSeats, seated, occupancyPct, activeDesks: activeDesks.length, maleCount, femaleCount }
  }, [desks, assignments])

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 overflow-x-auto">
      {/* Blackboard */}
      <div className="flex justify-center mb-6">
        <div className="bg-green-800 text-white text-sm font-medium px-12 py-2 rounded-lg shadow-inner select-none">
          BLACKBOARD
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-4 text-xs text-gray-500 justify-center">
        {/* Desk states */}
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
          <span className="w-3 h-3 rounded bg-gray-100 border border-gray-200 border-dashed" />
          Aisle
        </span>
        {/* Separator */}
        <span className="h-3 w-px bg-gray-300" />
        {/* Gender indicators */}
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          Male
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-pink-400" />
          Female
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

      {/* Summary footer */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-gray-400">
        <span>{rows} × {columns} grid</span>
        <span className="text-gray-300">·</span>
        <span className="tabular-nums">
          <span className="font-medium text-gray-600">{stats.seated}</span>/{stats.totalSeats} seats
        </span>
        <span className="text-gray-300">·</span>
        <span className={`tabular-nums font-medium ${
          stats.occupancyPct === 100
            ? 'text-green-600'
            : stats.occupancyPct >= 50
              ? 'text-amber-600'
              : 'text-gray-500'
        }`}>
          {stats.occupancyPct}% occupied
        </span>
        {(stats.maleCount > 0 || stats.femaleCount > 0) && (
          <>
            <span className="text-gray-300">·</span>
            <span className="flex items-center gap-2">
              {stats.maleCount > 0 && (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  <span className="tabular-nums">{stats.maleCount}</span>
                </span>
              )}
              {stats.femaleCount > 0 && (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                  <span className="tabular-nums">{stats.femaleCount}</span>
                </span>
              )}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
