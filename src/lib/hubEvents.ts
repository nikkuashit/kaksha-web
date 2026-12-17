/** Event types the hub knows today (used for the delivery log filter and plain-language names). */
export const HUB_EVENT_TYPES = [
  'fee_due_soon',
  'fee_overdue',
  'bus_arriving',
  'child_absent_no_leave',
  'child_absent_with_leave_info',
  'circular_published',
  'exam_result_published',
  'fee_receipt',
  'pickup_delay',
  'emergency_broadcast',
] as const
