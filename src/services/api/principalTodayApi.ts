/**
 * Principal "Today" dashboard: GET /reports/dashboard/principal_today/ (school admins only).
 *
 * The adapter makes the payload safe to render: every number is a finite number
 * and every list exists, but nothing is invented. Values the API reports as null
 * (e.g. collected_percent when nothing has fallen due yet) stay null so the page
 * can say "no data" instead of showing a fake 0%.
 */
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export interface OverdueFamily {
  family: string
  phone: string
  students: string[]
  amount_due: number
  days_overdue: number
  fee_count: number
}

export interface SectionAttendance {
  section_id: string
  section: string
  class_teacher: string
  enrolled: number
  present: number
  absent: number
  excused: number
  not_marked: number
  marked: boolean
  /** Period mode only: names of the periods still unmarked (absent in daily mode). */
  missing_periods: string[]
}

export interface NoTeacherPeriod {
  entry_id: string
  section: string
  period: string
  start_time: string
  subject: string
  teacher: string
  reason: 'on_leave' | 'no_teacher_assigned'
  substitution_status: string | null
}

export interface ActionItem {
  id: string
  title: string
  subtitle: string
  date: string | null
}

export type ActionKey =
  | 'leave_approvals'
  | 'workflow_approvals'
  | 'certificate_requests'
  | 'id_cards_ready'
  | 'announcement_drafts'

export interface ActionCard {
  key: ActionKey
  label: string
  count: number
  link: string
  items: ActionItem[]
  transfer_certificates?: number
}

export interface PrincipalToday {
  date: string
  school_name: string
  is_school_day: boolean
  holiday: string | null
  money: {
    collected_today: number
    collected_month: number
    pending_amount: number
    overdue_amount: number
    overdue_fee_count: number
    overdue_family_count: number
    expected_amount: number
    collected_percent: number | null
    top_overdue: OverdueFamily[]
  }
  attendance: {
    students: {
      enrolled: number
      present: number
      absent: number
      not_marked: number
      sections_total: number
      sections_not_marked: SectionAttendance[]
      by_section: SectionAttendance[]
    }
    staff: { total: number; present: number; absent: number; on_leave: number; not_checked_in: number }
    no_teacher: { count: number; items: NoTeacherPeriod[]; timetable_set_up: boolean }
  }
  actions: ActionCard[]
  week: {
    exams: { id: string; name: string; date: string; class_name: string; subject: string }[]
    fee_due_dates: { date: string; count: number; amount: number }[]
    events: { id: string; type: 'holiday' | 'ptm'; title: string; date: string }[]
    new_admissions: number
  }
  engagement: {
    parents_total: number
    parents_signed_in: number
    parents_never_signed_in: number
    signed_in_percent: number | null
    notifications_this_week: number
  }
  /** Students over the school's chronic-absence threshold (report_tools). */
  chronic_absence: {
    count: number
    window_days: number
    top: { student_id: string; name: string; section: string; absent_days: number; current_streak: number }[]
  }
}

type Raw = Record<string, unknown>

const num = (v: unknown): number => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const numOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') {return null}
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const str = (v: unknown): string =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : ''
function list<T>(v: unknown, map: (r: Raw) => T): T[] {
  return Array.isArray(v) ? v.map((r) => map((r ?? {}) as Raw)) : []
}

const toSection = (r: Raw): SectionAttendance => ({
  section_id: str(r.section_id),
  section: str(r.section),
  class_teacher: str(r.class_teacher),
  enrolled: num(r.enrolled),
  present: num(r.present),
  absent: num(r.absent),
  excused: num(r.excused),
  not_marked: num(r.not_marked),
  marked: Boolean(r.marked),
  missing_periods: Array.isArray(r.missing_periods)
    ? r.missing_periods
        .map((p: unknown) =>
          typeof p === 'string' ? p : str((p as Raw)?.period_name ?? (p as Raw)?.name ?? (p as Raw)?.period),
        )
        .filter(Boolean)
    : [],
})

export function adaptPrincipalToday(raw: unknown): PrincipalToday {
  const d = (raw ?? {}) as Raw
  const m = (d.money ?? {}) as Raw
  const a = (d.attendance ?? {}) as Raw
  const st = (a.students ?? {}) as Raw
  const sf = (a.staff ?? {}) as Raw
  const nt = (a.no_teacher ?? {}) as Raw
  const w = (d.week ?? {}) as Raw
  const e = (d.engagement ?? {}) as Raw
  const ch = (d.chronic_absence ?? {}) as Raw
  return {
    date: str(d.date),
    school_name: str(d.school_name),
    is_school_day: d.is_school_day !== false,
    holiday: d.holiday ? str(d.holiday) : null,
    money: {
      collected_today: num(m.collected_today),
      collected_month: num(m.collected_month),
      pending_amount: num(m.pending_amount),
      overdue_amount: num(m.overdue_amount),
      overdue_fee_count: num(m.overdue_fee_count),
      overdue_family_count: num(m.overdue_family_count),
      expected_amount: num(m.expected_amount),
      collected_percent: numOrNull(m.collected_percent),
      top_overdue: list(m.top_overdue, (r) => ({
        family: str(r.family),
        phone: str(r.phone),
        students: Array.isArray(r.students) ? r.students.map(str) : [],
        amount_due: num(r.amount_due),
        days_overdue: num(r.days_overdue),
        fee_count: num(r.fee_count),
      })),
    },
    attendance: {
      students: {
        enrolled: num(st.enrolled),
        present: num(st.present),
        absent: num(st.absent),
        not_marked: num(st.not_marked),
        sections_total: num(st.sections_total),
        sections_not_marked: list(st.sections_not_marked, toSection),
        by_section: list(st.by_section, toSection),
      },
      staff: {
        total: num(sf.total),
        present: num(sf.present),
        absent: num(sf.absent),
        on_leave: num(sf.on_leave),
        not_checked_in: num(sf.not_checked_in),
      },
      no_teacher: {
        count: num(nt.count),
        timetable_set_up: nt.timetable_set_up !== false,
        items: list(nt.items, (r) => ({
          entry_id: str(r.entry_id),
          section: str(r.section),
          period: str(r.period),
          start_time: str(r.start_time),
          subject: str(r.subject),
          teacher: str(r.teacher),
          reason: r.reason === 'on_leave' ? 'on_leave' : 'no_teacher_assigned',
          substitution_status: r.substitution_status ? str(r.substitution_status) : null,
        })),
      },
    },
    actions: list(d.actions, (r) => ({
      key: str(r.key) as ActionKey,
      label: str(r.label),
      count: num(r.count),
      link: str(r.link),
      transfer_certificates: r.transfer_certificates === undefined ? undefined : num(r.transfer_certificates),
      items: list(r.items, (i) => ({
        id: str(i.id),
        title: str(i.title),
        subtitle: str(i.subtitle),
        date: i.date ? str(i.date) : null,
      })),
    })),
    week: {
      exams: list(w.exams, (r) => ({
        id: str(r.id), name: str(r.name), date: str(r.date), class_name: str(r.class_name), subject: str(r.subject),
      })),
      fee_due_dates: list(w.fee_due_dates, (r) => ({ date: str(r.date), count: num(r.count), amount: num(r.amount) })),
      events: list(w.events, (r) => ({
        id: str(r.id), type: r.type === 'ptm' ? 'ptm' : 'holiday', title: str(r.title), date: str(r.date),
      })),
      new_admissions: num(w.new_admissions),
    },
    engagement: {
      parents_total: num(e.parents_total),
      parents_signed_in: num(e.parents_signed_in),
      parents_never_signed_in: num(e.parents_never_signed_in),
      signed_in_percent: numOrNull(e.signed_in_percent),
      notifications_this_week: num(e.notifications_this_week),
    },
    chronic_absence: {
      count: num(ch.count),
      window_days: num(ch.window_days),
      top: list(ch.top, (r) => ({
        student_id: str(r.student_id), name: str(r.name), section: str(r.section),
        absent_days: num(r.absent_days), current_streak: num(r.current_streak),
      })),
    },
  }
}

export const principalTodayApi = {
  async get(): Promise<PrincipalToday> {
    const response = await axios.get(`${API_BASE_URL}/reports/dashboard/principal_today/`, {
      headers: getAuthHeaders(),
    })
    return adaptPrincipalToday(response.data)
  },
}
