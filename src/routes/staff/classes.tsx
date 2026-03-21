/**
 * Staff Classes Page
 * View assigned classes and students
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { academicsService, type Section } from '../../services/api/academicsApi'
import {
  GraduationCap,
  Users,
  Search,
  ChevronRight,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/staff/classes')({
  component: StaffClasses,
})

function StaffClasses() {
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sections, setSections] = useState<Section[]>([])

  useEffect(() => {
    async function fetchSections() {
      setLoading(true)
      setError(null)
      try {
        const response = await academicsService.getSections({ is_active: true })
        const data = response.results || response
        setSections(Array.isArray(data) ? data : [])
      } catch (err) {
        setError('Failed to load sections')
        console.error('Sections load error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchSections()
  }, [])

  const filteredSections = sections.filter(
    (section) =>
      section.name.toLowerCase().includes(search.toLowerCase()) ||
      (section.full_name || '').toLowerCase().includes(search.toLowerCase())
  )

  const totalCapacity = sections.reduce((sum, section) => sum + (section.capacity || 0), 0)

  if (loading) {
    return (
      <StaffLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </StaffLayout>
    )
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Classes</h1>
            <p className="text-muted-foreground mt-1">
              View and manage your assigned classes
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search classes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 w-64 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{sections.length}</p>
                <p className="text-sm text-muted-foreground">Total Sections</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalCapacity}</p>
                <p className="text-sm text-muted-foreground">Total Capacity</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <ClipboardCheck className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {sections.filter((section) => section.class_teacher_name).length}
                </p>
                <p className="text-sm text-muted-foreground">With Class Teacher</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sections Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSections.map((section) => (
            <div
              key={section.id}
              className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{section.full_name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {section.grade_name} - Section {section.name}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{section.capacity || 0} Students (capacity)</span>
                  </div>
                  {section.class_teacher_name && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <BookOpen className="w-4 h-4" />
                      <span>Teacher: {section.class_teacher_name}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-border bg-muted/30 p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link
                    to="/staff/attendance"
                    search={{ class: section.id }}
                    className="p-2 hover:bg-emerald-100 rounded-lg transition-colors text-muted-foreground hover:text-emerald-600"
                    title="Mark Attendance"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/staff/grades"
                    search={{ class: section.id }}
                    className="p-2 hover:bg-blue-100 rounded-lg transition-colors text-muted-foreground hover:text-blue-600"
                    title="View Grades"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </Link>
                </div>
                <Link
                  to="/staff/attendance"
                  search={{ class: section.id }}
                  className="flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  View Details
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {filteredSections.length === 0 && !loading && (
          <div className="text-center py-12 bg-white rounded-lg border border-border">
            <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-1">No sections found</h3>
            <p className="text-sm text-muted-foreground">
              {search ? 'Try adjusting your search' : 'You have no assigned sections'}
            </p>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
