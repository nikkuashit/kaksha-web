/**
 * Student Assignments Page
 * Real homework from GET /academics/student-portal/assignments/, with submission.
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { PortalSkeleton, PortalError } from '../../components/student/PortalStates'
import { formatDate } from '../../lib/studentPortalFormat'
import { useStudentAssignments, useSubmitAssignment } from '../../hooks/useStudentPortal'
import { portalErrorMessage, type AssignmentStatus, type PortalAssignment } from '../../services/api/studentPortalApi'
import { BookOpen, CheckCircle2, AlertCircle, Clock, Upload } from 'lucide-react'

export const Route = createFileRoute('/student/assignments')({
  component: StudentAssignments,
})

const STATUS_LABEL: Record<AssignmentStatus, string> = {
  pending: 'Pending',
  submitted: 'Submitted',
  late: 'Submitted late',
  graded: 'Graded',
}
const STATUS_STYLE: Record<AssignmentStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  submitted: 'bg-blue-100 text-blue-700',
  late: 'bg-orange-100 text-orange-700',
  graded: 'bg-emerald-100 text-emerald-700',
}
const FILTERS: { value: AssignmentStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'late', label: 'Late' },
  { value: 'graded', label: 'Graded' },
]

function SubmitForm({ assignment, maxMb, onDone }: { assignment: PortalAssignment; maxMb: number; onDone: () => void }) {
  const submit = useSubmitAssignment()
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const tooBig = !!file && file.size > maxMb * 1024 * 1024

  return (
    <form
      className="mt-3 space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        submit.mutate({ id: assignment.id, text: text.trim(), file }, { onSuccess: onDone })
      }}
    >
      <label className="block text-sm font-medium" htmlFor={`text-${assignment.id}`}>Your answer</label>
      <textarea
        id={`text-${assignment.id}`}
        className="w-full rounded border border-border p-2 text-sm"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write your answer or notes for the teacher"
      />
      <div>
        <label className="text-sm font-medium flex items-center gap-2" htmlFor={`file-${assignment.id}`}>
          <Upload className="w-4 h-4" /> Attach a file (optional, up to {maxMb} MB)
        </label>
        <input id={`file-${assignment.id}`} type="file" className="text-sm mt-1" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        {tooBig && <p className="text-xs text-red-600 mt-1">This file is larger than {maxMb} MB.</p>}
      </div>
      {submit.isError && <p role="alert" className="text-sm text-red-600">{portalErrorMessage(submit.error)}</p>}
      <button
        type="submit"
        disabled={submit.isPending || tooBig || (!text.trim() && !file)}
        className="px-4 py-2 min-h-11 rounded-lg bg-emerald-600 text-white text-sm disabled:opacity-50"
      >
        {submit.isPending ? 'Submitting...' : 'Submit assignment'}
      </button>
    </form>
  )
}

export function StudentAssignments() {
  const [filter, setFilter] = useState<AssignmentStatus | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, isLoading, isError, refetch } = useStudentAssignments(filter === 'all' ? undefined : filter)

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
        <PortalError what="your assignments" onRetry={() => refetch()} />
      </StudentLayout>
    )
  }

  const s = data.summary

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
          <p className="text-muted-foreground">Homework from your teachers</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Pending', value: s.pending, icon: Clock, color: 'text-amber-600 bg-amber-100' },
            { label: 'Submitted', value: s.submitted + s.late, icon: CheckCircle2, color: 'text-blue-600 bg-blue-100' },
            { label: 'Graded', value: s.graded, icon: BookOpen, color: 'text-emerald-600 bg-emerald-100' },
            { label: 'Overdue', value: s.overdue, icon: AlertCircle, color: 'text-red-600 bg-red-100' },
          ].map((c) => (
            <div key={c.label} className="bg-white rounded-lg border border-border p-4">
              <div className={`p-2 rounded-lg w-fit mb-2 ${c.color}`}><c.icon className="w-5 h-5" /></div>
              <p className="text-2xl font-bold">{c.value}</p>
              <p className="text-sm text-muted-foreground">{c.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter assignments">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-2 min-h-11 rounded-lg text-sm border ${filter === f.value ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-border'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {data.results.length === 0 ? (
          <div className="bg-white rounded-lg border border-border p-10 text-center">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">{s.total === 0 ? 'No assignments yet' : 'No assignments match this filter'}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {s.total === 0 ? 'Homework from your teachers will show up here.' : 'Try another filter.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.results.map((a) => (
              <div key={a.id} className="bg-white rounded-lg border border-border p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">{a.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {a.subject}
                      {a.teacher ? ` | ${a.teacher}` : ''}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${STATUS_STYLE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
                </div>
                {a.description && <p className="text-sm text-foreground mt-2">{a.description}</p>}
                <p className="text-xs text-muted-foreground mt-2">
                  Assigned {formatDate(a.assigned_date)} | Due {formatDate(a.due_date)}
                  {a.is_overdue && <span className="text-red-600 ml-2">Overdue</span>}
                </p>
                {a.attachment_url && (
                  <a href={a.attachment_url} className="text-sm text-blue-600 hover:underline mt-2 inline-block" target="_blank" rel="noreferrer">Download attachment</a>
                )}

                {a.submission && (
                  <div className="mt-3 p-3 rounded-lg bg-muted/50 text-sm">
                    <p className="font-medium">Your submission{a.submission.submitted_at ? ` (${formatDate(a.submission.submitted_at)})` : ''}</p>
                    {a.submission.text && <p className="mt-1 whitespace-pre-wrap">{a.submission.text}</p>}
                    {a.submission.file_url && (
                      <a href={a.submission.file_url} className="text-blue-600 hover:underline" target="_blank" rel="noreferrer">{a.submission.file_name ?? 'Your file'}</a>
                    )}
                  </div>
                )}
                {a.grade && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-50 text-sm">
                    <p className="font-medium text-emerald-700">Marks: {a.grade.marks_obtained}/{a.grade.max_marks}{a.grade.percentage !== null ? ` (${a.grade.percentage}%)` : ''}</p>
                    {a.grade.feedback && <p className="mt-1">Teacher feedback: {a.grade.feedback}</p>}
                  </div>
                )}

                {a.can_submit && data.submissions_enabled && (
                  openId === a.id ? (
                    <SubmitForm assignment={a} maxMb={data.submission_rules.max_file_mb} onDone={() => setOpenId(null)} />
                  ) : (
                    <button type="button" onClick={() => setOpenId(a.id)} className="mt-3 px-4 py-2 min-h-11 rounded-lg border border-emerald-600 text-emerald-700 text-sm">
                      Submit work
                    </button>
                  )
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">{data.submission_rules.note}</p>
      </div>
    </StudentLayout>
  )
}
