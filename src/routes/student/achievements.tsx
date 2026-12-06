/**
 * Student Achievements Page
 * Achievements derived from the student's real attendance, results and homework
 * (GET /academics/student-portal/achievements/). Nothing is invented.
 */

import { createFileRoute } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { PortalSkeleton, PortalError } from '../../components/student/PortalStates'
import { formatDate } from '../../lib/studentPortalFormat'
import { useStudentAchievements } from '../../hooks/useStudentPortal'
import type { PortalAchievement } from '../../services/api/studentPortalApi'
import { Award, Trophy, Medal, Star, Calendar, BookOpen, ClipboardCheck } from 'lucide-react'

export const Route = createFileRoute('/student/achievements')({
  component: StudentAchievements,
})

const ICONS: Record<PortalAchievement['type'], typeof Award> = {
  perfect_attendance: ClipboardCheck,
  attendance_95: ClipboardCheck,
  score_90: Star,
  top_3_rank: Trophy,
  homework_streak: BookOpen,
}

export function StudentAchievements() {
  const { data, isLoading, isError, refetch } = useStudentAchievements()

  if (isLoading) {
    return (
      <StudentLayout>
        <PortalSkeleton />
      </StudentLayout>
    )
  }
  if (isError || !data) {
    return (
      <StudentLayout>
        <PortalError what="your achievements" onRetry={() => refetch()} />
      </StudentLayout>
    )
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Achievements</h1>
          <p className="text-muted-foreground">Earned automatically from your attendance, exams and homework</p>
        </div>

        {data.count === 0 ? (
          <div className="bg-white rounded-lg border border-border p-10 text-center">
            <Medal className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No achievements yet</p>
            <p className="text-sm text-muted-foreground mt-1">{data.hint}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.achievements.map((a) => {
              const Icon = ICONS[a.type] ?? Award
              return (
                <div key={a.key} className="bg-gradient-to-r from-amber-50 to-yellow-50 rounded-lg border border-amber-200 p-5 flex gap-4">
                  <div className="p-3 bg-amber-100 rounded-full h-fit"><Icon className="w-6 h-6 text-amber-600" /></div>
                  <div>
                    <h3 className="font-semibold text-foreground">{a.title}</h3>
                    <p className="text-sm text-muted-foreground">{a.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">{a.evidence}</p>
                    <p className="text-xs text-amber-700 mt-1 flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(a.earned_on)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="bg-white rounded-lg border border-border p-5">
          <h2 className="text-sm font-semibold text-foreground mb-2">How achievements work</h2>
          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
            {data.how_it_works.map((r) => (
              <li key={r.key}>{r.rule}</li>
            ))}
          </ul>
        </div>
      </div>
    </StudentLayout>
  )
}
