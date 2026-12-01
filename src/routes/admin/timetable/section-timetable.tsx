/**
 * Admin: weekly timetable of one section
 */
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { PageHeader } from '../../../components/shared'
import { Button } from '../../../components/ui/button'
import { Card, CardContent } from '../../../components/ui/card'
import { WeeklyGrid } from '../../../components/timetable/WeeklyGrid'
import { useSections } from '../../../hooks/useAcademics'
import { useSectionWeekly, useTimetableTemplates } from '../../../hooks/useTimetable'

export const Route = createFileRoute('/admin/timetable/section-timetable')({
  component: SectionTimetablePage,
})

function SectionTimetablePage() {
  const [sectionId, setSectionId] = useState('')
  const [templateId, setTemplateId] = useState('')
  const { data: sectionsData } = useSections({ is_active: true })
  const { data: templates = [] } = useTimetableTemplates({ is_active: true })
  const { data, isLoading, error } = useSectionWeekly(sectionId, templateId || undefined)
  const sections = sectionsData?.results ?? []

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader title="Section Timetable" description="Weekly schedule for a section">
          <Link to="/admin/timetable">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
          </Link>
        </PageHeader>
        <div className="flex flex-wrap gap-4">
          <select
            aria-label="Section"
            className="border rounded-md px-3 py-2 text-sm bg-background"
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
          >
            <option value="">Select a section</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name}
              </option>
            ))}
          </select>
          <select
            aria-label="Template"
            className="border rounded-md px-3 py-2 text-sm bg-background"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
          >
            <option value="">Default template</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.academic_year_name})
              </option>
            ))}
          </select>
        </div>
        <Card>
          <CardContent className="pt-6">
            {!sectionId && <p className="text-sm text-muted-foreground">Choose a section to see its timetable.</p>}
            {sectionId && isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
            {sectionId && error && (
              <p className="text-sm text-destructive">
                No timetable found. Make sure the section's academic year has a default template.
              </p>
            )}
            {data && <WeeklyGrid data={data} />}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
