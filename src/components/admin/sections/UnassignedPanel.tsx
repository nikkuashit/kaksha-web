/**
 * UnassignedPanel - Sidebar showing students without seats
 * Supports drag-to-assign, click-to-assign with row/col picker, and search filter
 */

import { useState, useMemo } from 'react'
import { UserX, ArrowRight, X, Search, CheckCircle2 } from 'lucide-react'

interface UnassignedStudent {
  id: string
  first_name: string
  last_name: string
  roll_number: string
  admission_number?: string
  photo_url?: string | null
  gender?: string
}

interface UnassignedPanelProps {
  students: UnassignedStudent[]
  maxRow: number
  maxCol: number
  onAssignToSeat: (studentId: string, row: number, col: number) => void
}

export function UnassignedPanel({ students, maxRow, maxCol, onAssignToSeat }: UnassignedPanelProps) {
  const [assigningStudent, setAssigningStudent] = useState<string | null>(null)
  const [targetRow, setTargetRow] = useState('')
  const [targetCol, setTargetCol] = useState('')
  const [search, setSearch] = useState('')

  const filteredStudents = useMemo(() => {
    if (!search.trim()) return students
    const q = search.toLowerCase()
    return students.filter(
      (s) =>
        s.first_name.toLowerCase().includes(q) ||
        s.last_name.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q),
    )
  }, [students, search])

  const handleAssign = (studentId: string) => {
    const row = parseInt(targetRow, 10)
    const col = parseInt(targetCol, 10)
    if (isNaN(row) || isNaN(col) || row < 1 || row > maxRow || col < 1 || col > maxCol) {
      return
    }
    onAssignToSeat(studentId, row - 1, col - 1)
    setAssigningStudent(null)
    setTargetRow('')
    setTargetCol('')
  }

  // All students seated — show success state
  if (students.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <h4 className="text-sm font-semibold text-gray-900">All Seated</h4>
        </div>
        <div className="flex flex-col items-center py-6 text-center">
          <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mb-3">
            <CheckCircle2 className="h-6 w-6 text-green-500" />
          </div>
          <p className="text-sm text-gray-600 font-medium">Every student has a seat!</p>
          <p className="text-xs text-gray-400 mt-1">
            Drag students between desks to rearrange
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <UserX className="h-4 w-4 text-amber-500" />
        <h4 className="text-sm font-semibold text-gray-900">
          Unassigned
        </h4>
        <span className="ml-auto text-xs font-medium px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
          {students.length}
        </span>
      </div>

      {/* Search (only show when > 5 students) */}
      {students.length > 5 && (
        <div className="relative mb-2">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or roll..."
            className="w-full pl-7 pr-7 py-1.5 text-xs border border-gray-200 rounded-lg focus:ring-1 focus:ring-blue-400 focus:border-blue-400 focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Student list */}
      <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
        {filteredStudents.length === 0 && search ? (
          <div className="py-4 text-center">
            <p className="text-xs text-gray-400">No matches for &ldquo;{search}&rdquo;</p>
          </div>
        ) : (
          filteredStudents.map((student) => {
            const isAssigning = assigningStudent === student.id
            const initials = (student.first_name[0] || '') + (student.last_name[0] || '')
            const genderColor =
              student.gender === 'female'
                ? 'border-l-pink-400'
                : student.gender === 'male'
                  ? 'border-l-blue-400'
                  : 'border-l-transparent'

            return (
              <div key={student.id}>
                <div
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/student-id', student.id)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border border-l-[3px] cursor-grab active:cursor-grabbing transition-colors ${
                    isAssigning
                      ? `bg-blue-50 border-blue-200 ${genderColor}`
                      : `bg-amber-50/60 border-amber-100 hover:border-amber-200 ${genderColor}`
                  }`}
                >
                  {student.photo_url ? (
                    <img
                      src={student.photo_url}
                      alt=""
                      className="h-6 w-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="h-6 w-6 rounded-full bg-amber-200 flex items-center justify-center text-[10px] font-bold text-amber-800 shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-900 truncate">
                      {student.first_name} {student.last_name}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      Roll: {student.roll_number}
                    </p>
                  </div>
                  {/* Assign arrow button */}
                  {!isAssigning ? (
                    <button
                      onClick={() => {
                        setAssigningStudent(student.id)
                        setTargetRow('')
                        setTargetCol('')
                      }}
                      aria-label={`Assign ${student.first_name} ${student.last_name} to seat`}
                      className="shrink-0 p-1 rounded hover:bg-amber-200/50 text-amber-600 hover:text-amber-800 transition-colors"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setAssigningStudent(null)}
                      aria-label="Cancel assignment"
                      className="shrink-0 p-1 rounded hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Row/Col input when assign arrow clicked */}
                {isAssigning && (
                  <div className="flex items-center gap-1.5 mt-1.5 ml-8">
                    <span className="text-[10px] text-gray-500">R</span>
                    <input
                      type="number"
                      min={1}
                      max={maxRow}
                      value={targetRow}
                      onChange={(e) => setTargetRow(e.target.value)}
                      placeholder="Row"
                      className="w-12 px-1.5 py-1 text-[11px] border border-gray-300 rounded focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAssign(student.id)
                      }}
                    />
                    <span className="text-[10px] text-gray-500">C</span>
                    <input
                      type="number"
                      min={1}
                      max={maxCol}
                      value={targetCol}
                      onChange={(e) => setTargetCol(e.target.value)}
                      placeholder="Col"
                      className="w-12 px-1.5 py-1 text-[11px] border border-gray-300 rounded focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAssign(student.id)
                      }}
                    />
                    <button
                      onClick={() => handleAssign(student.id)}
                      disabled={!targetRow || !targetCol}
                      className="px-2 py-1 text-[10px] font-medium bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Go
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      <p className="mt-3 text-[10px] text-gray-400 text-center leading-relaxed">
        Drag to grid · Click <ArrowRight className="inline h-3 w-3" /> to assign by row/col
      </p>
    </div>
  )
}
