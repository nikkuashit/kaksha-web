import { DAY_NAMES, type WeeklyTimetable } from '../../types/timetable.types'

/** Read-only period x day grid for the section_weekly API response. */
export function WeeklyGrid({ data }: { data: WeeklyTimetable }) {
  const dayNumbers = Array.from(new Set([0, 1, 2, 3, 4, 5, ...data.days.map((d) => d.day)])).sort()
  const byDay = new Map(data.days.map((d) => [d.day, d.periods]))
  if (data.periods.length === 0) {
    return <p className="text-sm text-muted-foreground">This template has no periods yet.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm" data-testid="weekly-grid">
        <thead>
          <tr>
            <th className="border p-2 text-left">Period</th>
            {dayNumbers.map((d) => (
              <th key={d} className="border p-2 text-left">
                {DAY_NAMES[d as keyof typeof DAY_NAMES]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.periods.map((period) => (
            <tr key={period.id}>
              <td className="border p-2 whitespace-nowrap">
                <div className="font-medium">{period.name}</div>
                <div className="text-xs text-muted-foreground">
                  {period.start_time.slice(0, 5)} - {period.end_time.slice(0, 5)}
                </div>
              </td>
              {dayNumbers.map((d) => {
                const entry = byDay.get(d)?.[period.id]
                return (
                  <td key={d} className="border p-2 align-top">
                    {entry ? (
                      <>
                        <div className="font-medium">{entry.subject_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {entry.teacher_name}
                          {entry.room ? ` • ${entry.room}` : ''}
                        </div>
                      </>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
