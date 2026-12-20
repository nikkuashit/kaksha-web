/**
 * The principal's "Today" screen. Presentational: data and query state come in as props.
 * Order = what needs the principal first (action list), then money, attendance, the week.
 * Every number comes from the API; empty means "all clear", never a placeholder.
 */
import { intlLocale } from '@/lib/locale'
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  type LucideIcon, AlertTriangle, Bell, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Clock, TrendingUp,
  UserCheck, UserX, Users, Wallet,
} from 'lucide-react'
import { ErrorState } from '@/components/ui/error-state'
import { formatMoney } from '@/lib/format'
import type { ActionKey, PrincipalToday } from '@/services/api/principalTodayApi'
import { SendRemindersButton } from './SendRemindersButton'
import { ChronicAbsenceBanner } from '@/components/report-tools/ChronicAbsenceNotice'

type Tone = 'red' | 'amber' | 'green' | 'neutral'

/** Status is shown with a coloured left edge and icon, never by tinting the whole card, so every
 *  surface is the same white as the other roles' pages. */
const TONE: Record<Tone, string> = {
  red: 'border-border border-l-4 border-l-red-500 bg-white text-foreground',
  amber: 'border-border border-l-4 border-l-amber-500 bg-white text-foreground',
  green: 'border-border border-l-4 border-l-emerald-500 bg-white text-foreground',
  neutral: 'border-border bg-white text-foreground',
}
const TONE_TEXT: Record<Tone, string> = {
  red: 'text-red-600',
  amber: 'text-amber-600',
  green: 'text-emerald-600',
  neutral: 'text-foreground',
}

const ACTION_ROUTES = {
  leave_approvals: '/admin/leave-approvals',
  workflow_approvals: '/admin/requests',
  certificate_requests: '/admin/certificates/requests',
  id_cards_ready: '/admin/id-cards',
  announcement_drafts: '/admin/communications/announcements',
} as const satisfies Record<ActionKey, string>

const GOOD_COLLECTION = 80
const OK_COLLECTION = 50
const GOOD_SIGNIN = 70
const OK_SIGNIN = 40

const fmtDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(intlLocale(), { weekday: 'short', day: 'numeric', month: 'short' })
}

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h3 id={id} className="text-lg font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  )
}

/** Icon chip colours, the same pattern the staff, student and parent home pages use. */
const CHIP: Record<Tone, string> = {
  red: 'bg-red-100 text-red-600',
  amber: 'bg-amber-100 text-amber-600',
  green: 'bg-emerald-100 text-emerald-600',
  neutral: 'bg-blue-100 text-blue-600',
}
const BAR: Record<Tone, string> = { red: 'bg-red-500', amber: 'bg-amber-500', green: 'bg-emerald-500', neutral: 'bg-blue-500' }
const DEFAULT_ICON: Record<Tone, LucideIcon> = { red: AlertTriangle, amber: Clock, green: CheckCircle2, neutral: Users }

/** KPI card: white surface, icon chip, big number. Matches the other roles' home pages. */
function Stat({ label, value, tone = 'neutral', hint, icon }: {
  label: string; value: ReactNode; tone?: Tone; hint?: string; icon?: LucideIcon
}) {
  const Icon = icon ?? DEFAULT_ICON[tone]
  return (
    <div className="rounded-lg border border-border bg-white p-5 transition-shadow hover:shadow-md">
      <div className={`mb-3 w-fit rounded-lg p-2 ${CHIP[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
      {hint && <p className={`mt-1 text-xs ${tone === 'red' ? 'text-red-600' : 'text-muted-foreground'}`}>{hint}</p>}
    </div>
  )
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-muted ${className}`} />
}

export function TodaySkeleton() {
  return (
    <div role="status" aria-label="Loading today's overview" className="space-y-6">
      <Skeleton className="h-24" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  )
}

interface NeedRow {
  key: string
  label: string
  count: number
  tone: Tone
  to: string
  detail?: string[]
}

function buildNeeds(data: PrincipalToday): NeedRow[] {
  const rows: NeedRow[] = []
  const unmarked = data.attendance.students.sections_not_marked
  if (unmarked.length > 0) {
    rows.push({
      key: 'attendance', label: 'Sections that have not marked attendance', count: unmarked.length, tone: 'red',
      to: '/admin/attendance',
      detail: unmarked.slice(0, 4).map((s) => {
        const base = s.class_teacher ? `${s.section} (${s.class_teacher})` : s.section
        return s.missing_periods.length > 0 ? `${base}: ${s.missing_periods.join(', ')}` : base
      }),
    })
  }
  const nt = data.attendance.no_teacher
  if (nt.count > 0) {
    rows.push({
      key: 'no_teacher', label: 'Periods with no teacher today', count: nt.count, tone: 'red',
      to: '/admin/timetable/substitutions',
      detail: nt.items.slice(0, 4).map((i) => `${i.section}, ${i.period} ${i.start_time}${i.substitution_status === 'pending' ? ' (substitute awaiting approval)' : ''}`),
    })
  }
  for (const a of data.actions) {
    if (a.count === 0) {continue}
    const detail = a.items.slice(0, 3).map((i) => (i.subtitle ? `${i.title}, ${i.subtitle}` : i.title))
    if (a.key === 'workflow_approvals' && a.transfer_certificates) {
      detail.unshift(`${a.transfer_certificates} transfer certificate${a.transfer_certificates === 1 ? '' : 's'}`)
    }
    rows.push({ key: a.key, label: a.label, count: a.count, tone: 'amber', to: ACTION_ROUTES[a.key] ?? '/admin', detail })
  }
  return rows
}

function NeedsAction({ data }: { data: PrincipalToday }) {
  const rows = buildNeeds(data)
  if (rows.length === 0) {
    return (
      <div className={`flex items-center gap-3 rounded-lg border p-4 ${TONE.green}`}>
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
        <div>
          <p className="font-semibold">All clear</p>
          <p className="text-sm opacity-80">Nothing is waiting for you today.</p>
        </div>
      </div>
    )
  }
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key}>
          {/* `to` is one of the typed admin routes above; rows only ever carry those literals */}
          <Link
            to={r.to as '/admin'}
            className={`flex min-h-14 items-center gap-3 rounded-lg border p-3 transition-colors hover:shadow-md ${TONE[r.tone]}`}
          >
            <span className={`min-w-10 text-center text-2xl font-bold ${TONE_TEXT[r.tone]}`}>{r.count}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{r.label}</span>
              {r.detail && r.detail.length > 0 && (
                <span className="block truncate text-sm opacity-80">{r.detail.join(' · ')}</span>
              )}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 opacity-60" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Money({ data }: { data: PrincipalToday }) {
  const m = data.money
  const pct = m.collected_percent
  const pctTone: Tone = pct === null ? 'neutral' : pct >= GOOD_COLLECTION ? 'green' : pct >= OK_COLLECTION ? 'amber' : 'red'
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected today" value={formatMoney(m.collected_today)} tone="green" icon={Wallet} />
        <Stat label="Collected this month" value={formatMoney(m.collected_month)} tone="green" icon={TrendingUp} />
        <Stat label="Pending (incl. late fees)" value={formatMoney(m.pending_amount)} tone={m.pending_amount > 0 ? 'amber' : 'green'} icon={Clock} />
        <Stat
          label="Overdue" value={formatMoney(m.overdue_amount)}
          tone={m.overdue_amount > 0 ? 'red' : 'green'} icon={AlertTriangle}
          hint={m.overdue_family_count > 0 ? `${m.overdue_family_count} famil${m.overdue_family_count === 1 ? 'y' : 'ies'}` : undefined}
        />
      </div>
      <div className="rounded-lg border border-border bg-white p-5">
        {pct === null ? (
          <p className="text-sm text-muted-foreground">No fees have fallen due yet, so there is no collection rate to show.</p>
        ) : (
          <>
            <div className="flex items-baseline justify-between">
              <p className="font-medium text-foreground">Collected of what has fallen due</p>
              <p className="text-xl font-bold text-foreground">{pct}%</p>
            </div>
            <div className="mt-2 h-2 rounded-full bg-muted" role="progressbar"
              aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Fees collected">
              <div className={`h-2 rounded-full ${BAR[pctTone]}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Expected so far: {formatMoney(m.expected_amount)}</p>
          </>
        )}
      </div>
      {m.top_overdue.length > 0 ? (
        <div className="rounded-lg border border-border bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-medium text-foreground">Biggest overdue families</h4>
            <SendRemindersButton />
          </div>
          <ul className="divide-y divide-border">
            {m.top_overdue.map((f) => (
              <li key={`${f.family}-${f.amount_due}`} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{f.family}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {f.students.join(', ')} · {f.days_overdue} day{f.days_overdue === 1 ? '' : 's'} overdue{f.phone ? ` · ${f.phone}` : ''}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-red-700 dark:text-red-300">{formatMoney(f.amount_due)}</p>
              </li>
            ))}
          </ul>
          <Link to="/admin/fees" className="mt-2 inline-block text-sm text-primary underline">Open fees</Link>
        </div>
      ) : (
        <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${TONE.green}`}>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> No overdue fees. All clear.
        </div>
      )}
    </div>
  )
}

function Attendance({ data }: { data: PrincipalToday }) {
  const { students, staff, no_teacher: nt } = data.attendance
  if (!data.is_school_day) {
    return <p className="rounded-lg border border-border bg-white p-4 text-sm text-muted-foreground">
      {data.holiday ? `Holiday: ${data.holiday}. ` : 'Not a school day. '}No attendance is expected today.</p>
  }
  return (
    <div className="space-y-4">
      <div>
        <h4 className="mb-2 text-sm font-medium text-muted-foreground">Students ({students.enrolled} enrolled)</h4>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Present" value={students.present} tone="green" icon={UserCheck} />
          <Stat label="Absent" value={students.absent} tone={students.absent > 0 ? 'amber' : 'neutral'} icon={UserX} />
          <Stat label="Not marked yet" value={students.not_marked} tone={students.not_marked > 0 ? 'red' : 'green'} icon={ClipboardList} />
        </div>
      </div>
      {students.sections_not_marked.length > 0 ? (
        <div className={`rounded-lg border p-3 ${TONE.red}`}>
          <p className="mb-2 flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-red-600" aria-hidden="true" /> {students.sections_not_marked.some((s) => s.missing_periods.length > 0)
              ? 'Periods not marked yet: chase these classes'
              : 'Not marked yet: chase these classes'}
          </p>
          <ul className="flex flex-wrap gap-2">
            {students.sections_not_marked.map((s) => (
              <li key={s.section_id} className="rounded-full bg-muted px-3 py-1 text-sm text-foreground">
                {s.section}{s.class_teacher ? ` · ${s.class_teacher}` : ''}
                {s.missing_periods.length > 0 ? ` · missing ${s.missing_periods.join(', ')}` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : students.sections_total > 0 ? (
        <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${TONE.green}`}>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> Every class has marked attendance.
        </div>
      ) : null}
      <div>
        <h4 className="mb-2 text-sm font-medium text-muted-foreground">Staff ({staff.total})</h4>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Present" value={staff.present} tone="green" icon={UserCheck} />
          <Stat label="Absent" value={staff.absent} tone={staff.absent > 0 ? 'amber' : 'neutral'} icon={UserX} />
          <Stat label="On leave" value={staff.on_leave} icon={CalendarDays} />
          <Stat label="Not checked in" value={staff.not_checked_in} icon={Clock} />
        </div>
      </div>
      {!nt.timetable_set_up ? (
        <p className="text-sm text-muted-foreground">No default timetable is set up, so teacher gaps cannot be checked.</p>
      ) : nt.count === 0 ? (
        <div className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${TONE.green}`}>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> Every period today has a teacher.
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="font-medium text-foreground">Periods needing a substitute ({nt.count})</h4>
            <Link to="/admin/timetable/substitutions" className="text-sm text-primary underline">Arrange</Link>
          </div>
          <ul className="divide-y divide-border text-sm">
            {nt.items.map((i) => (
              <li key={i.entry_id} className="flex flex-wrap justify-between gap-x-3 py-2">
                <span className="text-foreground">{i.start_time} · {i.section} · {i.subject}</span>
                <span className="text-muted-foreground">
                  {i.reason === 'on_leave' ? `${i.teacher} on leave` : 'No teacher assigned'}
                  {i.substitution_status === 'pending' ? ' · substitute pending' : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Week({ data }: { data: PrincipalToday }) {
  const w = data.week
  const empty = w.exams.length === 0 && w.fee_due_dates.length === 0 && w.events.length === 0
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-white p-4">
        <p><span className="text-2xl font-bold text-foreground">{w.new_admissions}</span>{' '}
          <span className="text-sm text-muted-foreground">new admission{w.new_admissions === 1 ? '' : 's'} in the last 7 days</span></p>
      </div>
      {empty ? (
        <p className="rounded-lg border border-border bg-white p-4 text-sm text-muted-foreground">
          Nothing scheduled in the next 7 days: no exams, fee due dates, holidays or PTMs.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          <WeekList title="Exams" empty="No exams" rows={w.exams.map((e) => ({ id: e.id, main: `${e.subject} · ${e.class_name}`, when: fmtDay(e.date) }))} to="/admin/exams" />
          <WeekList title="Fees falling due" empty="No fees due"
            rows={w.fee_due_dates.map((f) => ({ id: f.date, main: `${f.count} fee${f.count === 1 ? '' : 's'} · ${formatMoney(f.amount)}`, when: fmtDay(f.date) }))} to="/admin/fees" />
          <WeekList title="Holidays and PTM" empty="None"
            rows={w.events.map((e) => ({ id: e.id, main: `${e.title}${e.type === 'ptm' ? ' (PTM)' : ''}`, when: fmtDay(e.date) }))} />
        </div>
      )}
    </div>
  )
}

function WeekList({ title, rows, empty, to }: { title: string; rows: { id: string; main: string; when: string }[]; empty: string; to?: '/admin/exams' | '/admin/fees' }) {
  return (
    <div className="rounded-lg border border-border bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-medium text-foreground">{title}</h4>
        {to && rows.length > 0 && <Link to={to} className="text-xs text-primary underline">Open</Link>}
      </div>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : (
        <ul className="space-y-1 text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex justify-between gap-2">
              <span className="min-w-0 truncate text-foreground">{r.main}</span>
              <span className="shrink-0 text-muted-foreground">{r.when}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Engagement({ data }: { data: PrincipalToday }) {
  const e = data.engagement
  if (e.parents_total === 0) {
    return <p className="rounded-lg border border-border bg-white p-4 text-sm text-muted-foreground">No parent accounts yet.</p>
  }
  const pct = e.signed_in_percent ?? 0
  const tone: Tone = pct >= GOOD_SIGNIN ? 'green' : pct >= OK_SIGNIN ? 'amber' : 'red'
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Stat label={`of ${e.parents_total} parents have signed in`} value={`${e.parents_signed_in} (${pct}%)`} tone={tone} icon={Users} />
      <Stat label="Parents never signed in" value={e.parents_never_signed_in} icon={UserX} />
      <Stat label="Notifications sent this week" value={e.notifications_this_week} icon={Bell} />
    </div>
  )
}

interface Props {
  data: PrincipalToday | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

export function PrincipalTodayView({ data, isLoading, isError, onRetry }: Props) {
  if (isLoading) {return <TodaySkeleton />}
  if (isError || !data) {
    return <ErrorState title="Could not load today's overview" onRetry={onRetry} />
  }
  const day = new Date(`${data.date}T00:00:00`)
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">Today</h2>
        <p className="text-muted-foreground">
          {Number.isNaN(day.getTime()) ? '' : day.toLocaleDateString(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {data.school_name ? ` · ${data.school_name}` : ''}
        </p>
        {data.holiday && <p className={`mt-2 rounded-lg border p-2 text-sm ${TONE.amber}`}>Holiday today: {data.holiday}</p>}
      </div>
      <Section id="today-actions" title="Needs your action"><NeedsAction data={data} /></Section>
      <Section id="today-money" title="Fees"><Money data={data} /></Section>
      <Section id="today-attendance" title="Attendance today">
        <ChronicAbsenceBanner data={data.chronic_absence} />
        <Attendance data={data} />
      </Section>
      <Section id="today-week" title="This week"><Week data={data} /></Section>
      <Section id="today-engagement" title="Parent engagement"><Engagement data={data} /></Section>
    </div>
  )
}
