/**
 * RoomLayoutPicker - Dropdown to select/change room layout for a section
 */

import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { ChevronDown, Plus, LayoutGrid } from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import type { Section, RoomLayout } from '../../../services/api/academicsApi'

interface RoomLayoutPickerProps {
  section: Section
  onLayoutChanged: () => void
  onCreateNew: () => void
}

export function RoomLayoutPicker({ section, onLayoutChanged, onCreateNew }: RoomLayoutPickerProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const { data: layouts } = useQuery({
    queryKey: ['room-layouts'],
    queryFn: () => academicsService.getRoomLayouts({ is_active: true }),
  })

  const assignMutation = useMutation({
    mutationFn: (layoutId: string | null) =>
      academicsService.updateSection(section.id, { room_layout: layoutId }),
    onSuccess: () => {
      toast.success('Room layout updated')
      setOpen(false)
      onLayoutChanged()
    },
    onError: () => {
      toast.error('Failed to update room layout')
    },
  })

  // Close on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const currentLayout = section.room_layout_info

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <LayoutGrid className="h-4 w-4 text-gray-500" />
        <span className="max-w-[150px] truncate">
          {currentLayout ? currentLayout.name : 'Select Layout'}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-20 w-72 bg-white border border-gray-200 rounded-xl shadow-lg py-1 max-h-64 overflow-y-auto">
          {currentLayout && (
            <button
              onClick={() => assignMutation.mutate(null)}
              disabled={assignMutation.isPending}
              className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              Remove layout
            </button>
          )}

          <button
            onClick={() => { setOpen(false); onCreateNew() }}
            className="w-full px-4 py-2 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 border-b border-gray-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Create New Layout
          </button>

          {(layouts?.results || []).map((layout) => (
            <button
              key={layout.id}
              onClick={() => assignMutation.mutate(layout.id)}
              disabled={assignMutation.isPending}
              className={`w-full px-4 py-2 text-left hover:bg-blue-50 transition-colors ${
                section.room_layout === layout.id ? 'bg-blue-50' : ''
              }`}
            >
              <p className="text-sm font-medium text-gray-900">{layout.name}</p>
              <p className="text-xs text-gray-500">
                {layout.rows}×{layout.columns} &middot; {layout.total_seats} seats &middot;
                {layout.sections_count} section{layout.sections_count !== 1 ? 's' : ''}
              </p>
            </button>
          ))}

          {layouts && (layouts.results || []).length === 0 && (
            <div className="px-4 py-3 text-center text-sm text-gray-500">
              No layouts available
            </div>
          )}
        </div>
      )}
    </div>
  )
}
