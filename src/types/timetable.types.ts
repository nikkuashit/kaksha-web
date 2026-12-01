/**
 * Timetable/Schedule Management Types
 * TypeScript types for timetable-related data structures
 */

// ============================================================================
// Period Types
// ============================================================================

export enum PeriodType {
  REGULAR = 'regular',
  BREAK = 'break',
  LUNCH = 'lunch',
  ASSEMBLY = 'assembly',
}

export interface Period {
  id: string
  name: string
  start_time: string // HH:MM:SS format
  end_time: string // HH:MM:SS format
  period_type: PeriodType
  display_order: number
  is_active: boolean
  duration_minutes: number
  created_at: string
  updated_at: string
}

export interface PeriodCreate {
  name: string
  start_time: string
  end_time: string
  period_type?: PeriodType
  display_order?: number
  is_active?: boolean
}

export type PeriodUpdate = Partial<PeriodCreate>

// ============================================================================
// Day of Week
// ============================================================================

export enum DayOfWeek {
  MONDAY = 0,
  TUESDAY = 1,
  WEDNESDAY = 2,
  THURSDAY = 3,
  FRIDAY = 4,
  SATURDAY = 5,
  SUNDAY = 6,
}

export const DAY_NAMES: Record<DayOfWeek, string> = {
  [DayOfWeek.MONDAY]: 'Monday',
  [DayOfWeek.TUESDAY]: 'Tuesday',
  [DayOfWeek.WEDNESDAY]: 'Wednesday',
  [DayOfWeek.THURSDAY]: 'Thursday',
  [DayOfWeek.FRIDAY]: 'Friday',
  [DayOfWeek.SATURDAY]: 'Saturday',
  [DayOfWeek.SUNDAY]: 'Sunday',
}

export const SHORT_DAY_NAMES: Record<DayOfWeek, string> = {
  [DayOfWeek.MONDAY]: 'Mon',
  [DayOfWeek.TUESDAY]: 'Tue',
  [DayOfWeek.WEDNESDAY]: 'Wed',
  [DayOfWeek.THURSDAY]: 'Thu',
  [DayOfWeek.FRIDAY]: 'Fri',
  [DayOfWeek.SATURDAY]: 'Sat',
  [DayOfWeek.SUNDAY]: 'Sun',
}

// ============================================================================
// Timetable Template
// ============================================================================

export interface TimetableTemplate {
  id: string
  name: string
  academic_year: string
  academic_year_name: string
  /** Period ids in this template (writable) */
  periods: string[]
  periods_detail: Period[]
  period_count: number
  is_default: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TimetableTemplateCreate {
  name: string
  academic_year: string
  periods?: string[]
  is_default?: boolean
  is_active?: boolean
}

export type TimetableTemplateUpdate = Partial<TimetableTemplateCreate>

// ============================================================================
// Timetable Entry
// ============================================================================

export interface TimetableEntry {
  id: string
  template: string
  section: string
  section_name: string
  day_of_week: DayOfWeek
  day_name: string
  period: string
  period_name: string
  period_start_time: string
  period_end_time: string
  period_type: PeriodType
  subject: string | null
  subject_name: string | null
  teacher: string | null
  teacher_name: string | null
  room: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TimetableEntryCreate {
  template: string
  section: string
  day_of_week: DayOfWeek
  period: string
  subject?: string | null
  teacher?: string | null
  room?: string | null
  is_active?: boolean
}

export type TimetableEntryUpdate = Partial<
  Omit<TimetableEntryCreate, 'template' | 'section' | 'day_of_week' | 'period'>
>

export interface BulkTimetableEntry {
  section: string
  day_of_week: DayOfWeek
  period: string
  subject?: string | null
  teacher?: string | null
  room?: string | null
}

// ============================================================================
// Substitution Entry
// ============================================================================

export enum SubstitutionStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export interface SubstitutionEntry {
  id: string
  original_entry: string
  original_teacher_name: string | null
  substitute_teacher: string
  substitute_teacher_name: string
  section_name: string
  subject_name: string
  period_name: string
  day_of_week: DayOfWeek
  day_name: string
  date: string // YYYY-MM-DD format
  reason: string
  status: SubstitutionStatus
  notes: string
  approved_by: string | null
  approved_by_name: string | null
  approved_at: string | null
  created_by: string | null
  created_by_name: string | null
  created_at: string
  updated_at: string
}

export interface SubstitutionEntryCreate {
  original_entry: string
  substitute_teacher: string
  date: string
  reason?: string
  notes?: string
}

export interface SubstitutionEntryUpdate {
  substitute_teacher?: string
  reason?: string
  notes?: string
}

// ============================================================================
// Weekly Timetable View
// ============================================================================

/** Response of GET /timetable/entries/section_weekly/ */
export interface WeeklyTimetableDay {
  day: DayOfWeek
  day_name: string
  periods: Record<string, TimetableEntry> // period_id -> entry (only filled slots)
}

export interface WeeklyTimetable {
  section_id: string
  section_name: string
  academic_year: string
  template_name: string
  days: WeeklyTimetableDay[]
  periods: Period[]
}

// ============================================================================
// Teacher Schedule
// ============================================================================

export interface TeacherScheduleDay {
  day: DayOfWeek
  day_name: string
  entries: TimetableEntry[]
}

/** Response of GET /timetable/entries/teacher_schedule/ and my_schedule/ */
export interface TeacherSchedule {
  teacher_id: string
  teacher_name: string
  schedule: TeacherScheduleDay[]
  total_periods: number
}

// ============================================================================
// Filter & Query Types
// ============================================================================

export interface PeriodFilters {
  period_type?: PeriodType
  is_active?: boolean
}

export interface TimetableTemplateFilters {
  academic_year?: string
  is_default?: boolean
  is_active?: boolean
}

export interface TimetableEntryFilters {
  template?: string
  section?: string
  day_of_week?: DayOfWeek
  subject?: string
  teacher?: string
  is_active?: boolean
}

export interface SubstitutionFilters {
  date?: string
  substitute_teacher?: string
  original_entry?: string
  status?: SubstitutionStatus
}

// ============================================================================
// API Response Types
// ============================================================================

export interface PaginatedPeriods {
  count: number
  next: string | null
  previous: string | null
  results: Period[]
}

export interface PaginatedTimetableTemplates {
  count: number
  next: string | null
  previous: string | null
  results: TimetableTemplate[]
}

export interface PaginatedTimetableEntries {
  count: number
  next: string | null
  previous: string | null
  results: TimetableEntry[]
}

export interface PaginatedSubstitutions {
  count: number
  next: string | null
  previous: string | null
  results: SubstitutionEntry[]
}

// ============================================================================
// Dashboard/Analytics Types
// ============================================================================

export interface TimetableStats {
  total_templates: number
  active_templates: number
  total_entries: number
  pending_substitutions: number
  approved_substitutions: number
  coverage_percentage: number // % of periods filled
}

export interface TeacherWorkload {
  teacher_id: string
  teacher_name: string
  total_periods: number
  free_periods: number
  workload_percentage: number
}

export interface SectionCoverage {
  section_id: string
  section_name: string
  total_slots: number
  filled_slots: number
  coverage_percentage: number
  missing_periods: Array<{
    day: DayOfWeek
    period_name: string
  }>
}
