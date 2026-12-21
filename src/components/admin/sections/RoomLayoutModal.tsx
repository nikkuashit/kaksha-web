/**
 * RoomLayoutModal - Create/edit room layout with interactive grid preview
 * Click each desk cell to cycle capacity (1->2->3->disabled->1)
 */

import { useState, useCallback, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Save, RotateCcw, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import type { RoomLayout } from '../../../services/api/academicsApi'

interface DeskState {
  capacity: number
  is_active: boolean
}

interface RoomLayoutModalProps {
  layout?: RoomLayout
  onClose: () => void
  onCreated: (layout: RoomLayout) => void
}

function buildGrid(existing?: RoomLayout): DeskState[][] {
  const r = existing?.rows || 5
  const c = existing?.columns || 5
  const grid: DeskState[][] = Array.from({ length: r }, () =>
    Array.from({ length: c }, () => ({ capacity: 2, is_active: true }))
  )
  if (existing?.desks) {
    for (const desk of existing.desks) {
      if (desk.row < r && desk.column < c) {
        grid[desk.row][desk.column] = {
          capacity: desk.capacity,
          is_active: desk.is_active,
        }
      }
    }
  }
  return grid
}

export function RoomLayoutModal({ layout, onClose, onCreated }: RoomLayoutModalProps) {
  // Fetch full detail (with desks) when editing — always refetch, skip cache
  const { data: fullLayout, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['room-layout', layout?.id],
    queryFn: () => academicsService.getRoomLayout(layout!.id),
    enabled: !!layout?.id,
    staleTime: 0,
    gcTime: 0,
  })

  const resolved = layout?.id ? fullLayout : undefined
  const [name, setName] = useState(layout?.name || '')
  const [description, setDescription] = useState(layout?.description || '')
  const [rows, setRows] = useState(layout?.rows || 5)
  const [columns, setColumns] = useState(layout?.columns || 5)
  const [desks, setDesks] = useState<DeskState[][]>(() => buildGrid(resolved))
  const [initialized, setInitialized] = useState(!layout?.id)
  const queryClient = useQueryClient()

  // Once detail is fetched, reinitialize the grid with actual desk data
  useEffect(() => {
    if (fullLayout && !initialized) {
      setName(fullLayout.name)
      setDescription(fullLayout.description || '')
      setRows(fullLayout.rows)
      setColumns(fullLayout.columns)
      setDesks(buildGrid(fullLayout))
      setInitialized(true)
    }
  }, [fullLayout, initialized])

  const updateGridSize = useCallback((newRows: number, newCols: number) => {
    setRows(newRows)
    setColumns(newCols)
    setDesks((prev) => {
      const grid: DeskState[][] = Array.from({ length: newRows }, (_, r) =>
        Array.from({ length: newCols }, (_, c) => {
          if (r < prev.length && c < (prev[0]?.length || 0)) {
            return prev[r][c]
          }
          return { capacity: 2, is_active: true }
        })
      )
      return grid
    })
  }, [])

  const cycleDeskState = (r: number, c: number) => {
    setDesks((prev) => {
      const next = prev.map((row) => row.map((d) => ({ ...d })))
      const desk = next[r][c]
      if (!desk.is_active) {
        desk.is_active = true
        desk.capacity = 1
      } else if (desk.capacity < 3) {
        desk.capacity++
      } else {
        desk.is_active = false
        desk.capacity = 1
      }
      return next
    })
  }

  const resetGrid = () => {
    setDesks(
      Array.from({ length: rows }, () =>
        Array.from({ length: columns }, () => ({ capacity: 2, is_active: true }))
      )
    )
  }

  const createMutation = useMutation({
    mutationFn: () => {
      const desksData = desks.flatMap((row, r) =>
        row.map((d, c) => ({
          row: r,
          column: c,
          capacity: d.capacity,
          is_active: d.is_active,
        }))
      )

      if (layout) {
        return academicsService.updateRoomLayout(layout.id, {
          name,
          description,
          rows,
          columns,
          desks_data: desksData,
        })
      }
      return academicsService.createRoomLayout({
        name,
        rows,
        columns,
        description,
        desks_data: desksData,
      })
    },
    onSuccess: (data) => {
      toast.success(layout ? 'Layout updated' : 'Layout created')
      queryClient.invalidateQueries({ queryKey: ['room-layouts'] })
      queryClient.invalidateQueries({ queryKey: ['room-layout', layout?.id] })
      onCreated(data)
    },
    onError: () => {
      toast.error('Failed to save layout')
    },
  })

  const totalSeats = desks.flat().reduce((sum, d) => sum + (d.is_active ? d.capacity : 0), 0)
  const activeDesks = desks.flat().filter((d) => d.is_active).length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            {layout ? 'Edit Room Layout' : 'Create Room Layout'}
          </h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {isLoadingDetail ? (
          <div className="flex-1 flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Name + Description */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Room 101 Layout"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Grid Size */}
          <div className="flex items-center gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Rows</label>
              <input
                type="number"
                min={1}
                max={20}
                value={rows}
                onChange={(e) => updateGridSize(Math.max(1, Math.min(20, parseInt(e.target.value) || 1)), columns)}
                className="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
              />
            </div>
            <span className="text-gray-400 mt-5">×</span>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Columns</label>
              <input
                type="number"
                min={1}
                max={20}
                value={columns}
                onChange={(e) => updateGridSize(rows, Math.max(1, Math.min(20, parseInt(e.target.value) || 1)))}
                className="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
              />
            </div>
            <button
              onClick={resetGrid}
              className="mt-5 flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-gray-700 border border-gray-300 rounded-lg"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
            <div className="mt-5 ml-auto text-xs text-gray-500">
              {activeDesks} desks &middot; {totalSeats} seats
            </div>
          </div>

          {/* Interactive Grid Preview */}
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <p className="text-xs text-gray-500 mb-3 text-center">
              Click a desk to cycle: <span className="font-medium">1-seat → 2-seat → 3-seat → Aisle → 1-seat</span>
            </p>
            <div
              className="grid gap-2 mx-auto"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(50px, 1fr))`,
                maxWidth: `${columns * 70}px`,
              }}
            >
              {desks.map((row, r) =>
                row.map((desk, c) => (
                  <button
                    key={`${r}-${c}`}
                    onClick={() => cycleDeskState(r, c)}
                    className={`h-12 rounded-lg border-2 flex items-center justify-center text-xs font-bold transition-all hover:scale-105 ${
                      !desk.is_active
                        ? 'bg-gray-800/10 border-gray-300 border-dashed text-gray-400'
                        : desk.capacity === 1
                          ? 'bg-blue-50 border-blue-300 text-blue-700'
                          : desk.capacity === 2
                            ? 'bg-green-50 border-green-300 text-green-700'
                            : 'bg-purple-50 border-purple-300 text-purple-700'
                    }`}
                  >
                    {desk.is_active ? `×${desk.capacity}` : '—'}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => createMutation.mutate()}
            disabled={!name.trim() || createMutation.isPending || isLoadingDetail}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {createMutation.isPending ? 'Saving...' : layout ? 'Update Layout' : 'Create Layout'}
          </button>
        </div>
      </div>
    </div>
  )
}
