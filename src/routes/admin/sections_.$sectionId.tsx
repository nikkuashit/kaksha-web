/**
 * Admin Section Detail Page
 * View section details, manage class teacher, and seating arrangement
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { SectionDetail } from '../../components/admin/sections/SectionDetail'

type SectionTab = 'overview' | 'subjects' | 'overrides' | 'exams' | 'fees' | 'seating'

interface SectionDetailSearch {
  tab?: SectionTab
}

const validTabs: SectionTab[] = ['overview', 'subjects', 'overrides', 'exams', 'fees', 'seating']

export const Route = createFileRoute('/admin/sections_/$sectionId')({
  component: AdminSectionDetail,
  validateSearch: (search: Record<string, unknown>): SectionDetailSearch => ({
    tab: validTabs.includes(search.tab as SectionTab) ? (search.tab as SectionTab) : undefined,
  }),
})

function AdminSectionDetail() {
  const navigate = useNavigate()
  const { sectionId } = Route.useParams()
  const { tab } = Route.useSearch()

  const handleBack = () => {
    navigate({ to: '/admin/sections' })
  }

  return (
    <AdminLayout width="wide">
      <SectionDetail sectionId={sectionId} onBack={handleBack} initialTab={tab} />
    </AdminLayout>
  )
}
