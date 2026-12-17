/** Fixtures shared by the hub component tests (not a test file itself). */
import type {
  CallTask, CatalogEntry, HubEvent, HubHealth, HubSettings, HubUsage, LadderStep, PolicyRow,
} from '../../services/api/hubApi'

export const SETTINGS: HubSettings = {
  enabled: false,
  daily_cap_per_channel: { whatsapp: 500, sms: 300 },
  monthly_cost_cap: '1500.00',
  alert_threshold_percent: 80,
  assume_consent_for_transactional: false,
  default_language: '',
  hours: {
    working_weekdays: [0, 1, 2, 3, 4, 5],
    open_time: '08:00:00',
    close_time: '15:00:00',
    timezone: 'Asia/Kolkata',
    closed_dates: ['2026-12-25'],
    message_window_start: '07:00:00',
    message_window_end: '21:00:00',
  },
  provider: 'console',
  languages: { en: 'English', hi: 'हिन्दी (Hindi)' },
}

export const HEALTH: HubHealth = {
  provider: 'console',
  testMode: null,
  templates: { approved: 8, pending: 2, rejected: 1, total: 11 },
  lastWorkerRun: '2026-12-16T09:30:00Z',
  queueDepth: 3,
  failures: 0,
}

export const USAGE: HubUsage = {
  period: '2026-12',
  total_est_cost: '12.4000',
  monthly_cost_cap: '1500.00',
  monthly_percent_used: 0.8,
  alert_threshold_percent: 80,
  channels: [
    { channel: 'in_app', count: 40, est_cost: '0', daily_cap: null, sent_today: 3, daily_percent_used: null },
    { channel: 'push', count: 30, est_cost: '0', daily_cap: null, sent_today: 2, daily_percent_used: null },
    { channel: 'whatsapp', count: 31, est_cost: '10.8500', daily_cap: 500, sent_today: 450, daily_percent_used: 90 },
    { channel: 'sms', count: 5, est_cost: '1.5500', daily_cap: 300, sent_today: 4, daily_percent_used: 1.3 },
    { channel: 'voice', count: 0, est_cost: '0', daily_cap: null, sent_today: 0, daily_percent_used: null },
  ],
  by_event: [],
}

export const LADDER_2: LadderStep[] = [
  { channels: ['in_app', 'push', 'whatsapp'], wait_seconds: 600, require_ack: false },
  { channels: ['sms'], wait_seconds: 0, require_ack: false },
]

export const LADDER_5: LadderStep[] = [
  { channels: ['in_app', 'push', 'whatsapp', 'sms', 'voice'], wait_seconds: 600, require_ack: true },
  { channels: ['voice'], wait_seconds: 600, require_ack: true, repeat: 2 },
  { channels: ['call_task'], wait_seconds: 900, require_ack: true, assign_role: 'class_teacher' },
  { channels: ['call_task'], wait_seconds: 0, require_ack: true, assign_role: 'principal' },
]

export const CATALOG_DUE: CatalogEntry = {
  event_type: 'fee_due_soon', label: 'Fee due soon', description: 'A fee is due in the next few days.',
  default_severity: 2, min_severity: 1, severities: [2], channels: ['in_app', 'push', 'whatsapp', 'sms'],
  audience: 'guardians', task_role: 'fee_desk', dedupe_hours: 24, required_payload: ['amount', 'due_date'],
  default_ladders: { 2: LADDER_2 },
}

export const CATALOG_ABSENT: CatalogEntry = {
  event_type: 'child_absent_no_leave', label: 'Child absent, no leave',
  description: 'Marked absent with no approved leave: possible safety issue.',
  default_severity: 5, min_severity: 5, severities: [5], channels: ['in_app', 'push', 'whatsapp', 'sms', 'voice'],
  audience: 'guardians', task_role: 'class_teacher', dedupe_hours: 20, required_payload: ['date'],
  default_ladders: { 5: LADDER_5 },
}

export const POLICY_DUE: PolicyRow = {
  event_type: 'fee_due_soon', label: 'Fee due soon', default_severity: 2, severity_override: null, severity: 2,
  enabled: true, calls_allowed: true, customised: false, ladder: LADDER_2, default_ladder: LADDER_2, custom_ladder: null,
}

export const POLICY_ABSENT: PolicyRow = {
  event_type: 'child_absent_no_leave', label: 'Child absent, no leave', default_severity: 5, severity_override: null,
  severity: 5, enabled: true, calls_allowed: true, customised: false, ladder: LADDER_5, default_ladder: LADDER_5, custom_ladder: null,
}

export const TASK_OPEN: CallTask = {
  id: 't1', status: 'open', reason: 'Absent with no leave on 16 Dec', assigned_role: 'class_teacher', assigned_to: null,
  student: 's1', student_name: 'Aarav', guardian_name: 'Meera Sharma', guardian_phone: '*********3210', phone_masked: true,   // the API masks numbers until a reveal
  contacts: [{ name: 'Meera Sharma', phone: '*********3210', relation: 'Mother' }],
  due_at: '2020-01-01T10:00:00Z', notes: '', outcome: '', completed_at: null, created_at: '2020-01-01T09:00:00Z',
  event_type: 'child_absent_no_leave', severity: 5,
}

export const TASK_MINE: CallTask = { ...TASK_OPEN, id: 't2', assigned_to: 7, status: 'in_progress', student_name: 'Diya', due_at: '2999-01-01T10:00:00Z' }
export const TASK_DONE: CallTask = {
  ...TASK_OPEN, id: 't3', status: 'done', assigned_to: 7, student_name: 'Kabir', outcome: 'reached',
  notes: 'Spoke to father, child is ill', completed_at: '2026-12-15T11:00:00Z', due_at: null,
}

export const EVENTS: HubEvent[] = [{
  id: 'e1', event_type: 'child_absent_no_leave', severity: 5, student: 's1', created_at: '2026-12-16T08:00:00Z',
  acknowledged_at: null, acknowledged_via: '',
  deliveries: [
    { id: 'd1', channel: 'whatsapp', status: 'delivered', contact_masked: '******5678', guardian: 'Meera Sharma', error_code: '', attempt: 1, ladder_step: 0, sent_at: '2026-12-16T08:01:00Z', escalate_after: null },
    { id: 'd2', channel: 'voice', status: 'failed', contact_masked: '+919876543210', guardian: 'Meera Sharma', error_code: 'no_answer', attempt: 1, ladder_step: 1, sent_at: '2026-12-16T08:12:00Z', escalate_after: null },
  ],
}]
