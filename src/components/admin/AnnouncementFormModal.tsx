/**
 * Create / edit an announcement, including several attachments.
 * New files are picked and listed here; existing ones can be removed.
 */
import { useRef, useState } from 'react'
import { Paperclip, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useRemoveAnnouncementAttachment,
} from '../../hooks/useCommunications'
import {
  ANNOUNCEMENT_ATTACHMENT_ACCEPT,
  ANNOUNCEMENT_ATTACHMENT_MAX_COUNT,
  ANNOUNCEMENT_ATTACHMENT_MAX_MB,
} from '../../types/communications.types'
import type {
  Announcement,
  AnnouncementAttachment,
  AnnouncementType,
  Priority,
  TargetAudience,
} from '../../types/communications.types'

const ALLOWED = ANNOUNCEMENT_ATTACHMENT_ACCEPT.split(',')

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {return `${bytes} B`}
  if (bytes < 1024 * 1024) {return `${(bytes / 1024).toFixed(0)} KB`}
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Returns an error message, or null when the file may be attached. */
export function checkAttachment(file: File, currentCount: number): string | null {
  const ext = file.name.includes('.') ? `.${file.name.split('.').pop()!.toLowerCase()}` : ''
  if (!ALLOWED.includes(ext)) {return `${file.name}: file type not allowed`}
  if (file.size > ANNOUNCEMENT_ATTACHMENT_MAX_MB * 1024 * 1024) {
    return `${file.name}: larger than ${ANNOUNCEMENT_ATTACHMENT_MAX_MB} MB`
  }
  if (currentCount >= ANNOUNCEMENT_ATTACHMENT_MAX_COUNT) {
    return `At most ${ANNOUNCEMENT_ATTACHMENT_MAX_COUNT} attachments`
  }
  return null
}

export function AttachmentLinks({ items }: { items?: AnnouncementAttachment[] }) {
  if (!items?.length) {return null}
  return (
    <ul className="flex flex-wrap gap-2 mt-2">
      {items.map((a) => (
        <li key={a.id}>
          <a
            href={a.url ?? '#'}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-muted text-foreground hover:underline"
          >
            <Paperclip className="w-3 h-3" />
            {a.name} ({formatFileSize(a.size)})
          </a>
        </li>
      ))}
    </ul>
  )
}

interface Props {
  announcement: Announcement | null
  onClose: () => void
}

export function AnnouncementFormModal({ announcement, onClose }: Props) {
  const createMutation = useCreateAnnouncement()
  const updateMutation = useUpdateAnnouncement()
  const removeMutation = useRemoveAnnouncementAttachment()
  const input = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(announcement?.title ?? '')
  const [content, setContent] = useState(announcement?.content ?? '')
  const [type, setType] = useState<AnnouncementType>(announcement?.announcement_type ?? 'general')
  const [priority, setPriority] = useState<Priority>(announcement?.priority ?? 'medium')
  const [audience, setAudience] = useState<TargetAudience>(announcement?.target_audience ?? 'all')
  const [files, setFiles] = useState<File[]>([])
  const [existing, setExisting] = useState<AnnouncementAttachment[]>(announcement?.attachments ?? [])

  const total = existing.length + files.length

  const pick = (list: FileList | null) => {
    if (!list) {return}
    const next = [...files]
    for (const f of Array.from(list)) {
      const problem = checkAttachment(f, existing.length + next.length)
      if (problem) {toast.error(problem)}
      else {next.push(f)}
    }
    setFiles(next)
    if (input.current) {input.current.value = ''}
  }

  const removeExisting = async (a: AnnouncementAttachment) => {
    if (!announcement) {return}
    try {
      await removeMutation.mutateAsync({ id: announcement.id, attachmentId: a.id })
      setExisting((cur) => cur.filter((x) => x.id !== a.id))
    } catch {
      toast.error('Failed to remove attachment')
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      title,
      content,
      announcement_type: type,
      priority,
      target_audience: audience,
      files,
    }
    try {
      if (announcement) {
        await updateMutation.mutateAsync({ id: announcement.id, data: payload })
        toast.success('Announcement updated')
      } else {
        await createMutation.mutateAsync(payload)
        toast.success('Announcement created')
      }
      onClose()
    } catch {
      toast.error('Failed to save announcement')
    }
  }

  const busy = createMutation.isPending || updateMutation.isPending

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <form
        onSubmit={submit}
        className="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90dvh] overflow-y-auto space-y-4"
      >
        <h3 className="text-lg font-semibold">
          {announcement ? 'Edit Announcement' : 'New Announcement'}
        </h3>
        <input
          aria-label="Title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full px-3 py-2 border border-border rounded-lg"
        />
        <textarea
          aria-label="Content"
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Content"
          rows={5}
          className="w-full px-3 py-2 border border-border rounded-lg"
        />
        <div className="grid grid-cols-3 gap-2">
          <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value as AnnouncementType)} className="px-2 py-2 border border-border rounded-lg">
            <option value="general">General</option>
            <option value="academic">Academic</option>
            <option value="event">Event</option>
            <option value="emergency">Emergency</option>
          </select>
          <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="px-2 py-2 border border-border rounded-lg">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select aria-label="Audience" value={audience} onChange={(e) => setAudience(e.target.value as TargetAudience)} className="px-2 py-2 border border-border rounded-lg">
            <option value="all">Everyone</option>
            <option value="staff">Staff</option>
            <option value="parents">Parents</option>
            <option value="students">Students</option>
            {audience === 'specific_grades' && <option value="specific_grades">Specific grades</option>}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              Attachments ({total}/{ANNOUNCEMENT_ATTACHMENT_MAX_COUNT})
            </span>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={total >= ANNOUNCEMENT_ATTACHMENT_MAX_COUNT}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted disabled:opacity-50"
            >
              <Paperclip className="w-4 h-4" /> Add files
            </button>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              data-testid="attachment-input"
              accept={ANNOUNCEMENT_ATTACHMENT_ACCEPT}
              onChange={(e) => pick(e.target.files)}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            PDF, images, Word, Excel. Up to {ANNOUNCEMENT_ATTACHMENT_MAX_MB} MB each.
          </p>
          <ul className="mt-2 space-y-1">
            {existing.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-sm">
                <span>{a.name} ({formatFileSize(a.size)})</span>
                <button type="button" aria-label={`Remove ${a.name}`} onClick={() => removeExisting(a)} className="p-1 text-red-600">
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between text-sm">
                <span>{f.name} ({formatFileSize(f.size)}) <em className="text-muted-foreground">new</em></span>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="p-1 text-red-600">
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm hover:bg-muted rounded-lg">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}
