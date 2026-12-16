/**
 * Group (chain) dashboard: totals, per-school comparison, billing, reports
 * and (owners only) the "Add school" wizard.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Building2, Eye, Loader2, Plus } from 'lucide-react'
import { ErrorState } from '../ui/error-state'
import { formatINR } from '../../lib/format'
import { selectOrgSlug } from '../../lib/orgSlug'
import { useGroupDashboard, useMyGroups } from '../../hooks/useGroups'
import type { GroupDashboardSchool, GroupId, MyGroup } from '../../services/api/groupsApi'
import { AddSchoolDialog } from './AddSchoolDialog'
import { BillingTab } from './BillingTab'
import { ReportsTab } from './ReportsTab'
import { SchoolsTable } from './SchoolsTable'
import { attentionReasons, percentLabel } from './groupUtils'

type TabId = 'overview' | 'billing' | 'reports'
const TABS: TabId[] = ['overview', 'billing', 'reports']
const SELECTED_GROUP_KEY = 'kaksha.group.selected'

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-bold text-foreground mt-1">{value}</dd>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  )
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex justify-center py-16" role="status" aria-label={label}>
      <Loader2 className="w-6 h-6 animate-spin text-primary" aria-hidden />
    </div>
  )
}

export function GroupDashboardPage() {
  const { t } = useTranslation('groups')
  const queryClient = useQueryClient()
  const mine = useMyGroups()
  const [tab, setTab] = useState<TabId>('overview')
  const [adding, setAdding] = useState(false)
  const [chosenId, setChosenId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SELECTED_GROUP_KEY)
    } catch {
      return null
    }
  })

  const groups = mine.data ?? []
  const group: MyGroup | undefined = groups.find((g) => String(g.id) === chosenId) ?? groups[0]
  const dashboard = useGroupDashboard(group?.id)
  const isOwner = group?.role === 'owner'

  const chooseGroup = (id: string) => {
    setChosenId(id)
    try {
      localStorage.setItem(SELECTED_GROUP_KEY, id)
    } catch {
      // storage unavailable: choice only lasts for this visit
    }
    setTab('overview')
  }

  const openSchool = (school: GroupDashboardSchool) => {
    // Nothing from the group view (or another school) may linger in the cache.
    queryClient.clear()
    selectOrgSlug(school.slug, { to: '/admin', groupRole: group?.role, groupId: group?.id })
  }

  if (mine.isLoading) {
    return <Spinner label={t('loading')} />
  }
  if (mine.isError) {
    return (
      <ErrorState
        title={t('error.title')}
        description={t('error.description')}
        onRetry={() => void mine.refetch()}
        retryLabel={t('retry')}
      />
    )
  }
  if (!group) {
    return (
      <div className="text-center py-16">
        <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" aria-hidden />
        <h1 className="text-xl font-semibold">{t('noGroups.title')}</h1>
        <p className="text-muted-foreground mt-2">{t('noGroups.body')}</p>
      </div>
    )
  }

  const totals = dashboard.data?.totals
  const attentionCount = (dashboard.data?.schools ?? []).filter((s) => attentionReasons(s).length > 0).length

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground break-words">{group.name}</h1>
          <p className="text-muted-foreground text-sm flex items-center gap-2 flex-wrap">
            <span>{t('subtitle', { count: group.schools.length })}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-muted">
              {group.role === 'viewer' && <Eye className="w-3 h-3" aria-hidden />}
              {t(`role.${group.role}`)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {groups.length > 1 && (
            <div>
              <label htmlFor="group-picker" className="sr-only">{t('pickGroup')}</label>
              <select
                id="group-picker"
                value={String(group.id)}
                onChange={(e) => chooseGroup(e.target.value)}
                className="px-3 min-h-10 border border-border rounded-lg bg-white text-sm"
              >
                {groups.map((g) => (
                  <option key={String(g.id)} value={String(g.id)}>{g.name}</option>
                ))}
              </select>
            </div>
          )}
          {isOwner && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-2 px-4 min-h-10 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <Plus className="w-4 h-4" aria-hidden />
              {t('add.button')}
            </button>
          )}
        </div>
      </header>

      <div role="tablist" aria-label={t('tabs.label')} className="flex gap-1 border-b border-border overflow-x-auto">
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            id={`group-tab-${id}`}
            type="button"
            aria-selected={tab === id}
            aria-controls={`group-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={`px-4 min-h-11 text-sm font-medium border-b-2 -mb-px whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              tab === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t(`tabs.${id}`)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`group-panel-${tab}`} aria-labelledby={`group-tab-${tab}`} className="space-y-6">
        {tab === 'overview' && (
          <>
            {dashboard.isLoading && <Spinner label={t('loading')} />}
            {dashboard.isError && (
              <ErrorState
                title={t('error.title')}
                description={t('error.description')}
                onRetry={() => void dashboard.refetch()}
                retryLabel={t('retry')}
              />
            )}
            {dashboard.data && totals && (
              <>
                <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label={t('kpi.label')}>
                  <Kpi label={t('kpi.schools')} value={totals.schools} />
                  <Kpi label={t('kpi.students')} value={totals.students} />
                  <Kpi label={t('kpi.staff')} value={totals.staff} />
                  <Kpi
                    label={t('kpi.attendance')}
                    value={percentLabel(totals.attendance_percent_today)}
                    hint={t('kpi.attendanceHint')}
                  />
                  <Kpi label={t('kpi.billed')} value={formatINR(totals.fees_billed)} />
                  <Kpi label={t('kpi.collected')} value={formatINR(totals.fees_collected)} />
                  <Kpi label={t('kpi.outstanding')} value={formatINR(totals.fees_outstanding)} />
                  <Kpi label={t('kpi.chronic')} value={totals.chronic_absent_students} hint={t('kpi.chronicHint')} />
                </dl>

                {attentionCount > 0 && (
                  <p role="status" className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {t('attention.summary', { count: attentionCount })}
                  </p>
                )}

                {dashboard.data.schools.length === 0 ? (
                  <p className="text-center text-muted-foreground py-10">{t('empty.schools')}</p>
                ) : (
                  <SchoolsTable schools={dashboard.data.schools} onOpenSchool={openSchool} />
                )}
              </>
            )}
          </>
        )}
        {tab === 'billing' && <BillingTab groupId={group.id} />}
        {tab === 'reports' && <ReportsTab groupId={group.id} isOwner={isOwner} />}
      </div>

      {adding && (
        <AddSchoolDialog
          groupId={group.id as GroupId}
          schools={group.schools}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  )
}
