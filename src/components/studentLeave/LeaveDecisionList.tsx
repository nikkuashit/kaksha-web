import { useEffect, useState } from 'react'
import { CalendarCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { SkeletonCard } from '@/components/ui/loading-skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { useLeaveRequests } from '@/hooks/useStudentLeave'
import { academicsService } from '@/services/api/academicsApi'
import { LEAVE_STATUSES, type StudentLeaveRequest } from '@/services/api/studentLeaveApi'
import { DecideDialog } from './DecideDialog'
import { LeavePager } from './LeavePager'
import { LeaveRequestCard } from './LeaveRequestCard'

const field = 'px-3 py-2 min-h-[44px] border border-border rounded-lg text-sm bg-white'
const PAGE = 20

/**
 * Class teacher (`mode="staff"`, pending / history tabs) and school office (`mode="admin"`, filters).
 * The server decides what each role may see; this list just shows what it gets.
 */
export function LeaveDecisionList({ mode }: { mode: 'staff' | 'admin' }) {
  const { t } = useTranslation('studentLeave')
  const { readOnly } = useAuth()
  const [tab, setTab] = useState<'pending' | 'history'>('pending')
  const [status, setStatus] = useState('')
  const [section, setSection] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [deciding, setDeciding] = useState<{ request: StudentLeaveRequest; decision: 'approve' | 'reject' } | null>(null)

  const sections = useQuery({
    queryKey: ['student-leave', 'sections'],
    queryFn: () => academicsService.getSections({ is_active: true }),
    enabled: mode === 'admin',
    retry: false,
  })

  const statusFilter = mode === 'staff'
    ? (tab === 'pending' ? 'pending' : 'approved,rejected,cancelled')
    : status
  useEffect(() => setPage(1), [tab, status, section, from, to])

  const list = useLeaveRequests({
    status: statusFilter || undefined, section: mode === 'admin' ? section || undefined : undefined,
    date_from: mode === 'admin' ? from || undefined : undefined, date_to: mode === 'admin' ? to || undefined : undefined,
    page, page_size: PAGE,
  })
  const rows = list.data?.results ?? []
  const filtered = mode === 'admin' && !!(status || section || from || to)
  const title = mode === 'staff' ? t('staff.title') : t('admin.title')

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">{mode === 'staff' ? t('staff.subtitle') : t('admin.subtitle')}</p>
      </div>

      {mode === 'staff' ? (
        <div role="tablist" aria-label={title} className="inline-flex rounded-lg border border-border bg-white p-1">
          {(['pending', 'history'] as const).map((k) => (
            <button
              key={k} type="button" role="tab" aria-selected={tab === k} id={`leave-tab-${k}`}
              onClick={() => setTab(k)}
              className={`px-4 py-2 min-h-[44px] rounded-md text-sm font-medium ${tab === k ? 'bg-emerald-600 text-white' : 'text-muted-foreground hover:bg-muted'}`}
            >
              {k === 'pending' ? t('staff.pending') : t('staff.history')}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-white p-3">
          <div>
            <label htmlFor="lv-status" className="block text-xs font-medium mb-1">{t('admin.status')}</label>
            <select id="lv-status" className={field} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{t('admin.allStatuses')}</option>
              {LEAVE_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lv-section" className="block text-xs font-medium mb-1">{t('admin.section')}</label>
            <select id="lv-section" className={field} value={section} onChange={(e) => setSection(e.target.value)}>
              <option value="">{t('admin.allSections')}</option>
              {(sections.data?.results ?? []).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lv-from" className="block text-xs font-medium mb-1">{t('admin.from')}</label>
            <input id="lv-from" type="date" className={field} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label htmlFor="lv-to" className="block text-xs font-medium mb-1">{t('admin.to')}</label>
            <input id="lv-to" type="date" className={field} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </div>
          {filtered && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => { setStatus(''); setSection(''); setFrom(''); setTo('') }}>
              {t('admin.clear')}
            </Button>
          )}
        </div>
      )}

      <div role={mode === 'staff' ? 'tabpanel' : undefined} aria-labelledby={mode === 'staff' ? `leave-tab-${tab}` : undefined}>
        {list.isLoading ? (
          <SkeletonCard />
        ) : list.isError ? (
          <ErrorState
            title={t('staff.loadError')} description={t('staff.loadErrorBody')} retryLabel={t('staff.retry')}
            onRetry={() => void list.refetch()}
          />
        ) : rows.length === 0 ? (
          <div className="py-12 text-center" data-testid="leave-empty">
            <CalendarCheck className="mx-auto h-10 w-10 text-gray-400" aria-hidden />
            <p className="mt-3 font-medium">
              {mode === 'staff'
                ? (tab === 'pending' ? t('staff.noPending') : t('staff.noHistory'))
                : (filtered ? t('admin.noResults') : t('admin.empty'))}
            </p>
            {mode === 'staff' && tab === 'pending' && <p className="text-sm text-muted-foreground">{t('staff.noPendingBody')}</p>}
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {rows.map((r) => (
                <LeaveRequestCard
                  key={r.id} request={r} showStudent
                  actions={r.status === 'pending' && !readOnly ? (
                    <>
                      <Button size="sm" className="min-h-[44px] sm:min-h-0" onClick={() => setDeciding({ request: r, decision: 'approve' })}>
                        {t('decide.approve')}
                      </Button>
                      <Button size="sm" variant="outline" className="min-h-[44px] sm:min-h-0" onClick={() => setDeciding({ request: r, decision: 'reject' })}>
                        {t('decide.reject')}
                      </Button>
                    </>
                  ) : undefined}
                />
              ))}
            </ul>
            <LeavePager page={page} count={list.data?.count ?? 0} pageSize={PAGE} onPage={setPage} />
          </>
        )}
      </div>

      <DecideDialog request={deciding?.request ?? null} decision={deciding?.decision ?? 'approve'} onClose={() => setDeciding(null)} />
    </div>
  )
}
