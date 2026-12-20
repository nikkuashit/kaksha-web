/**
 * SectionDetail - Main section detail component
 * Displays section info, class teacher management, and seating arrangement
 */

import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Users,
  GraduationCap,
  Calendar,
  LayoutGrid,
  BookOpen,
  SlidersHorizontal,
  ClipboardList,
  CreditCard,
} from 'lucide-react'
import { toast } from 'sonner'
import { academicsService } from '../../../services/api/academicsApi'
import type { Section, SectionSeatingResponse } from '../../../services/api/academicsApi'
import { ClassTeacherInline } from './ClassTeacherInline'
import { SeatingArrangement } from './SeatingArrangement'
import { SubjectsTeachersTab } from './SubjectsTeachersTab'
import { SubjectOverridesTab } from './SubjectOverridesTab'
import { SectionExamsTab } from './SectionExamsTab'
import { SectionFeesTab } from './SectionFeesTab'

interface SectionDetailProps {
  sectionId: string
  onBack: () => void
  initialTab?: 'overview' | 'subjects' | 'overrides' | 'exams' | 'fees' | 'seating'
}

type SectionTab = 'overview' | 'subjects' | 'overrides' | 'exams' | 'fees' | 'seating'

export function SectionDetail({ sectionId, onBack, initialTab }: SectionDetailProps) {
  const [activeTab, setActiveTab] = useState<SectionTab>(initialTab || 'overview')
  const queryClient = useQueryClient()

  const { data: section, isLoading, error } = useQuery({
    queryKey: ['section', sectionId],
    queryFn: () => academicsService.getSection(sectionId),
  })

  const { data: seatingData, isLoading: seatingLoading } = useQuery({
    queryKey: ['section-seating', sectionId],
    queryFn: () => academicsService.getSectionSeating(sectionId),
    enabled: activeTab === 'seating',
  })

  const refreshSection = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['section', sectionId] })
  }, [queryClient, sectionId])

  const refreshSeating = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['section-seating', sectionId] })
  }, [queryClient, sectionId])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (error || !section) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Failed to load section details</p>
        <button onClick={onBack} className="mt-4 text-blue-600 hover:underline">
          Go back
        </button>
      </div>
    )
  }

  const tabs: { id: SectionTab; label: string; icon: typeof Users }[] = [
    { id: 'overview', label: 'Overview', icon: Users },
    { id: 'subjects', label: 'Subjects & Teachers', icon: BookOpen },
    { id: 'overrides', label: 'Subject Overrides', icon: SlidersHorizontal },
    { id: 'exams', label: 'Exams', icon: ClipboardList },
    { id: 'fees', label: 'Fees', icon: CreditCard },
    { id: 'seating', label: 'Seating', icon: LayoutGrid },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {section.grade_name} - Section {section.name}
          </h1>
          <p className="text-sm text-gray-500">
            {section.academic_year_name} &middot; {section.room_layout_info ? section.room_layout_info.name : 'No room layout'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <OverviewTab section={section} onRefresh={refreshSection} />
      )}
      {activeTab === 'subjects' && (
        <SubjectsTeachersTab section={section} />
      )}
      {activeTab === 'overrides' && (
        <SubjectOverridesTab section={section} />
      )}
      {activeTab === 'exams' && (
        <SectionExamsTab section={section} />
      )}
      {activeTab === 'fees' && (
        <SectionFeesTab section={section} />
      )}
      {activeTab === 'seating' && (
        <SeatingArrangement
          section={section}
          seatingData={seatingData ?? null}
          isLoading={seatingLoading}
          onRefresh={refreshSeating}
        />
      )}
    </div>
  )
}

function OverviewTab({ section, onRefresh }: { section: Section; onRefresh: () => void }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Section Info Card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Section Information</h3>
        <div className="space-y-3">
          <InfoRow
            icon={<GraduationCap className="h-4 w-4 text-gray-400" />}
            label="Grade"
            value={section.grade_name}
          />
          <InfoRow
            icon={<Users className="h-4 w-4 text-gray-400" />}
            label="Students"
            value={section.capacity !== null
              ? `${section.student_count} / ${section.capacity}`
              : `${section.student_count} (no layout)`}
          />
          <InfoRow
            icon={<LayoutGrid className="h-4 w-4 text-gray-400" />}
            label="Room Layout"
            value={section.room_layout_info
              ? `${section.room_layout_info.name} (${section.room_layout_info.rows}×${section.room_layout_info.columns}, ${section.room_layout_info.total_seats} seats)`
              : 'Not assigned'}
          />
          <InfoRow
            icon={<Calendar className="h-4 w-4 text-gray-400" />}
            label="Academic Year"
            value={section.academic_year_name}
          />
          {section.capacity !== null && (
            <div className="pt-2">
              <CapacityBar utilization={section.capacity_utilization} status={section.capacity_status} />
            </div>
          )}
        </div>
      </div>

      {/* Class Teacher Card */}
      <ClassTeacherInline section={section} onRefresh={onRefresh} />
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        {icon}
        {label}
      </div>
      <span className="text-sm font-medium text-gray-900">{value}</span>
    </div>
  )
}

function CapacityBar({ utilization, status }: { utilization: number; status: string }) {
  const color =
    status === 'full' || status === 'overcapacity'
      ? 'bg-red-500'
      : status === 'near_full'
        ? 'bg-amber-500'
        : 'bg-green-500'

  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Capacity</span>
        <span>{utilization.toFixed(0)}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${Math.min(utilization, 100)}%` }}
        />
      </div>
    </div>
  )
}
