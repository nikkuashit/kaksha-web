/**
 * Teacher homework management: list, create, roster and grading.
 * Data comes from /academics/homework/ via useHomework hooks.
 */
import { intlLocale, schoolTodayIso } from '@/lib/locale'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { BookOpen, Calendar, Paperclip, Plus, Search, Trash2, Users, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/loading-skeleton'
import { useConfirm } from '@/components/ui/confirm-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  useCreateHomework,
  useDeleteHomework,
  useGradeSubmission,
  useHomeworkList,
  useHomeworkOptions,
  useRoster,
} from '@/hooks/useHomework'
import {
  homeworkErrorMessage,
  type Homework,
  type HomeworkStatus,
  type RosterRow,
  type RosterStatus,
} from '@/services/api/homeworkApi'

const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString(intlLocale(), { day: 'numeric', month: 'short', year: 'numeric' })

const SELECT_CLASS =
  'h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50'

const STATUS_LABEL: Record<RosterStatus, string> = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  late: 'Late',
}
const STATUS_STYLE: Record<RosterStatus, string> = {
  not_submitted: 'bg-gray-100 text-gray-700',
  submitted: 'bg-emerald-100 text-emerald-700',
  late: 'bg-amber-100 text-amber-700',
}

export function HomeworkManager() {
  const [search, setSearch] = useState('')
  const [section, setSection] = useState('')
  const [subject, setSubject] = useState('')
  const [status, setStatus] = useState<'' | HomeworkStatus>('')
  const [creating, setCreating] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      search: search.trim() || undefined,
      section: section || undefined,
      subject: subject || undefined,
      status: status || undefined,
    }),
    [search, section, subject, status],
  )
  const list = useHomeworkList(filters)
  const options = useHomeworkOptions()

  if (openId) {
    return <HomeworkDetail id={openId} onBack={() => setOpenId(null)} />
  }

  const items = list.data?.results ?? []
  const filtered = Boolean(filters.search || filters.section || filters.subject || filters.status)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Assignments</h1>
          <p className="text-sm text-muted-foreground">Homework for the classes you teach</p>
        </div>
        <Button onClick={() => setCreating(true)} disabled={options.isLoading}>
          <Plus className="w-4 h-4" /> New assignment
        </Button>
      </div>

      <div className="bg-white rounded-lg border border-border p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            aria-label="Search assignments"
            placeholder="Search assignments..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select aria-label="Filter by class" className={SELECT_CLASS} value={section} onChange={(e) => setSection(e.target.value)}>
          <option value="">All classes</option>
          {options.data?.sections.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select aria-label="Filter by subject" className={SELECT_CLASS} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">All subjects</option>
          {options.data?.subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select aria-label="Filter by status" className={SELECT_CLASS} value={status} onChange={(e) => setStatus(e.target.value as '' | HomeworkStatus)}>
          <option value="">Open and closed</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {list.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading assignments">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full" />)}
        </div>
      ) : list.isError ? (
        <ErrorState
          title="Could not load assignments"
          detail={homeworkErrorMessage(list.error, '')}
          onRetry={() => list.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={filtered ? 'No assignments match' : 'No assignments yet'}
          description={filtered ? 'Try clearing the filters.' : 'Create your first assignment for a class you teach.'}
          action={!filtered ? <Button onClick={() => setCreating(true)}>New assignment</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((hw) => (
            <HomeworkCard key={hw.id} hw={hw} onOpen={() => setOpenId(hw.id)} />
          ))}
        </div>
      )}

      {creating && <CreateDialog onClose={() => setCreating(false)} />}
    </div>
  )
}

function HomeworkCard({ hw, onOpen }: { hw: Homework; onOpen: () => void }) {
  const pct = hw.total_students ? Math.round((hw.submitted_count / hw.total_students) * 100) : 0
  return (
    <button
      type="button"
      onClick={onOpen}
      className="text-left bg-white rounded-xl border border-border p-5 hover:shadow-lg transition-shadow"
    >
      <span
        className={`px-2 py-1 text-xs font-medium rounded-full ${
          hw.status === 'open' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-700'
        }`}
      >
        {hw.status === 'open' ? 'Open' : 'Closed'}
      </span>
      <h3 className="text-lg font-semibold text-foreground mt-3 mb-2">{hw.title}</h3>
      <div className="space-y-1 text-sm text-muted-foreground mb-4">
        <div className="flex items-center gap-2"><BookOpen className="w-4 h-4" />{hw.section.name} - {hw.subject.name}</div>
        <div className="flex items-center gap-2"><Calendar className="w-4 h-4" />Due {fmtDate(hw.due_date)}</div>
        {hw.attachment_url && <div className="flex items-center gap-2"><Paperclip className="w-4 h-4" />Attachment</div>}
      </div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground">Submitted</span>
        <span className="font-medium">{hw.submitted_count} of {hw.total_students}</span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
    </button>
  )
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const options = useHomeworkOptions()
  const create = useCreateHomework()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [section, setSection] = useState('')
  const [subject, setSubject] = useState('')
  const [due, setDue] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')

  const sections = options.data?.sections ?? []
  const subjectIds = sections.find((s) => s.id === section)?.subject_ids ?? []
  const subjects = (options.data?.subjects ?? []).filter((s) => subjectIds.includes(s.id))
  const today = schoolTodayIso()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!title.trim() || !section || !subject || !due) {
      setError('Title, class, subject and due date are required.')
      return
    }
    try {
      await create.mutateAsync({
        title: title.trim(), description, section, subject, due_date: due, attachment: file,
      })
      toast.success('Assignment created. Students and parents have been notified.')
      onClose()
    } catch (err) {
      setError(homeworkErrorMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New assignment</DialogTitle>
          <DialogDescription>Students and parents of the class are notified.</DialogDescription>
        </DialogHeader>
        {options.isError ? (
          <ErrorState title="Could not load your classes" onRetry={() => options.refetch()} />
        ) : sections.length === 0 && !options.isLoading ? (
          <p className="text-sm text-muted-foreground">
            You are not assigned to any class and subject yet. Ask the school office to assign you.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="hw-title">Title</Label>
              <Input id="hw-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="hw-section">Class</Label>
                <select
                  id="hw-section"
                  className={`${SELECT_CLASS} w-full`}
                  value={section}
                  onChange={(e) => { setSection(e.target.value); setSubject('') }}
                >
                  <option value="">Select class</option>
                  {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="hw-subject">Subject</Label>
                <select
                  id="hw-subject"
                  className={`${SELECT_CLASS} w-full`}
                  value={subject}
                  disabled={!section}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option value="">Select subject</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="hw-due">Due date</Label>
              <Input id="hw-due" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="hw-desc">Description</Label>
              <Textarea id="hw-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="hw-file">Attachment (optional, up to 10 MB)</Label>
              <Input
                id="hw-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Creating...' : 'Create assignment'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function HomeworkDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const roster = useRoster(id)
  const del = useDeleteHomework()
  const { confirm, dialog } = useConfirm()
  const [grading, setGrading] = useState<RosterRow | null>(null)
  const hw = roster.data?.homework

  const remove = async () => {
    if (!hw) {return}
    const ok = await confirm({
      title: 'Delete this assignment?',
      description: hw.submitted_count > 0
        ? 'Students have already submitted work, so it will be archived and hidden instead of erased.'
        : 'This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (!ok) {return}
    try {
      const r = await del.mutateAsync(hw.id)
      toast.success(r.archived ? 'Assignment archived.' : 'Assignment deleted.')
      onBack()
    } catch (err) {
      toast.error(homeworkErrorMessage(err))
    }
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" /> Back to assignments
      </button>

      {roster.isLoading ? (
        <div aria-busy="true" aria-label="Loading roster" className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : roster.isError || !roster.data || !hw ? (
        <ErrorState title="Could not load this assignment" onRetry={() => roster.refetch()} />
      ) : (
        <>
          <div className="bg-white rounded-xl border border-border p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-foreground">{hw.title}</h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {hw.section.name} - {hw.subject.name} - Due {fmtDate(hw.due_date)}
                </p>
              </div>
              {hw.can_edit && (
                <Button variant="outline" onClick={remove} disabled={del.isPending}>
                  <Trash2 className="w-4 h-4" /> Delete
                </Button>
              )}
            </div>
            {hw.description && <p className="text-sm mt-3 whitespace-pre-wrap">{hw.description}</p>}
            {hw.attachment_url && (
              <a href={hw.attachment_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-emerald-700 mt-3">
                <Paperclip className="w-4 h-4" /> {hw.attachment_name}
              </a>
            )}
            <p className="flex items-center gap-2 text-sm mt-4">
              <Users className="w-4 h-4" />
              <span className="font-medium">{roster.data.summary.submitted_total} of {roster.data.summary.total} submitted</span>
              <span className="text-muted-foreground">
                ({roster.data.summary.late} late, {roster.data.summary.graded} graded)
              </span>
            </p>
          </div>

          {roster.data.students.length === 0 ? (
            <EmptyState icon={Users} title="No students in this class" description="Students enrolled in the class will appear here." />
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className="p-3">Roll</th>
                    <th className="p-3">Student</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Submitted</th>
                    <th className="p-3">Work</th>
                    <th className="p-3">Marks</th>
                    <th className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {roster.data.students.map((s) => (
                    <tr key={s.student_id} className="border-t border-border">
                      <td className="p-3">{s.roll_number}</td>
                      <td className="p-3 font-medium">{s.name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 text-xs rounded-full ${STATUS_STYLE[s.status]}`}>{STATUS_LABEL[s.status]}</span>
                      </td>
                      <td className="p-3">{s.submitted_at ? new Date(s.submitted_at).toLocaleString(intlLocale()) : '-'}</td>
                      <td className="p-3">
                        {s.file_url ? <a href={s.file_url} target="_blank" rel="noreferrer" className="text-emerald-700">Open file</a> : s.submission_text ? 'Text answer' : '-'}
                      </td>
                      <td className="p-3">{s.marks_obtained !== null ? `${Number(s.marks_obtained)}/${Number(s.max_marks)}` : '-'}</td>
                      <td className="p-3 text-right">
                        {s.submission_id && s.status !== 'not_submitted' && hw.can_edit && (
                          <Button size="sm" variant="outline" onClick={() => setGrading(s)}>
                            {s.marks_obtained !== null ? 'Regrade' : 'Grade'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {grading && hw && <GradeDialog homeworkId={id} row={grading} onClose={() => setGrading(null)} />}
      {dialog}
    </div>
  )
}

function GradeDialog({ homeworkId, row, onClose }: { homeworkId: string; row: RosterRow; onClose: () => void }) {
  const grade = useGradeSubmission(homeworkId)
  const [marks, setMarks] = useState(row.marks_obtained !== null ? String(Number(row.marks_obtained)) : '')
  const [max, setMax] = useState(row.max_marks !== null ? String(Number(row.max_marks)) : '')
  const [feedback, setFeedback] = useState(row.teacher_feedback)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const m = Number(marks)
    const mx = Number(max)
    if (marks === '' || Number.isNaN(m) || m < 0) { setError('Enter the marks obtained.'); return }
    if (max === '' || Number.isNaN(mx) || mx <= 0) { setError('Enter the maximum marks.'); return }
    if (m > mx) { setError('Marks cannot be more than the maximum.'); return }
    try {
      await grade.mutateAsync({
        submissionId: row.submission_id!,
        data: { marks_obtained: m, max_marks: mx, teacher_feedback: feedback },
      })
      toast.success('Grade saved.')
      onClose()
    } catch (err) {
      setError(homeworkErrorMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grade {row.name}</DialogTitle>
          <DialogDescription>{STATUS_LABEL[row.status]}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="g-marks">Marks obtained</Label>
              <Input id="g-marks" type="number" min="0" step="0.5" value={marks} onChange={(e) => setMarks(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="g-max">Out of</Label>
              <Input id="g-max" type="number" min="0" step="0.5" value={max} onChange={(e) => setMax(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="g-feedback">Feedback</Label>
            <Textarea id="g-feedback" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={grade.isPending}>{grade.isPending ? 'Saving...' : 'Save grade'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
