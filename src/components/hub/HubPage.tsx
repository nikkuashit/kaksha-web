import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { useAuth } from '../../contexts/AuthContext'
import { HubOverviewTab } from './HubOverviewTab'
import { HubPolicyTab } from './PolicyMatrixTab'
import { HubHoursTab } from './HubHoursTab'
import { CallTasksPanel } from './CallTasksPanel'
import { DeliveryLogTab } from './DeliveryLogTab'

const ADMIN_ROLES = ['school_admin', 'group_admin', 'super_admin']

/** Admin > Communication > Alerts & reminders. Only school admins change anything; group viewers look. */
export function HubPage() {
  const { t } = useTranslation('hub')
  const { user, readOnly } = useAuth()
  const isAdmin = !!user && ADMIN_ROLES.includes(user.role)
  const canEdit = isAdmin && !readOnly

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto space-y-3" data-testid="hub-admin-only">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('adminOnly')}</p>
        <Link to="/admin/call-tasks" className="text-primary underline">{t('calls.title')}</Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>
      <Tabs defaultValue="overview" className="space-y-4">
        <div className="overflow-x-auto">
          <TabsList className="h-auto flex-wrap justify-start gap-1">
            {(['overview', 'rules', 'hours', 'calls', 'log'] as const).map((k) => (
              <TabsTrigger key={k} value={k} className="min-h-[44px] sm:min-h-[32px]">{t(`tabs.${k}`)}</TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="overview"><HubOverviewTab canEdit={canEdit} /></TabsContent>
        <TabsContent value="rules"><HubPolicyTab canEdit={canEdit} /></TabsContent>
        <TabsContent value="hours"><HubHoursTab canEdit={canEdit} /></TabsContent>
        <TabsContent value="calls"><CallTasksPanel canReassign={canEdit} /></TabsContent>
        <TabsContent value="log"><DeliveryLogTab /></TabsContent>
      </Tabs>
    </div>
  )
}
