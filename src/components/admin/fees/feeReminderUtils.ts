const MAX_DAY = 30

export function stageLabel(stage: string): string {
  if (stage === 'due_today') {
    return 'Due today'
  }
  const m = /^(before|overdue)_(\d+)$/.exec(stage)
  if (!m) {
    return stage
  }
  return m[1] === 'before' ? `${m[2]} days before due` : `${m[2]} days overdue`
}

/** "3, 0" -> [3, 0]; null when anything is not a whole number 0-30. */
export function parseDays(text: string): number[] | null {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean)
  const nums = parts.map(Number)
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > MAX_DAY)) {
    return null
  }
  return Array.from(new Set(nums)).sort((a, b) => b - a)
}
