import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Settings } from 'lucide-react'
import { AttendanceSettingsCard } from '../../components/attendance/AttendanceSettingsCard'
import { ReportCardFormatCard } from '../../components/compliance/ReportCardFormatCard'
import { SchoolIdentityCard } from '../../components/identity/SchoolIdentityCard'
import { LocaleSettingsCard } from '../../components/identity/LocaleSettingsCard'
import { AuthoritiesSection } from '../../components/identity/AuthoritiesSection'
import { YourPlanCard } from '../../components/pricing/YourPlanCard'

export const Route = createFileRoute('/admin/settings')({
  component: SettingsManager,
})

function SettingsManager() {
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
            <p className="text-muted-foreground">
              Configure website settings and preferences
            </p>
          </div>
        </div>

        <SchoolIdentityCard />

        <LocaleSettingsCard />

        <AuthoritiesSection />

        <AttendanceSettingsCard />

        <ReportCardFormatCard />

        <YourPlanCard />

        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <Settings className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Settings Management</h2>
          <p className="text-muted-foreground">
            This feature is coming soon. You can manage settings via the Django admin panel.
          </p>
          <a
            href={`${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/admin/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Open Django Admin
          </a>
        </div>
      </div>
    </AdminLayout>
  )
}
