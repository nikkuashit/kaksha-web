import { intlLocale } from '@/lib/locale'
import { X } from 'lucide-react'
import type { AuditEntry } from '../../../services/api/auditApi'

function show(v: unknown): string {
  return typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v as string | number | boolean | null | undefined)
}

function Pane({ title, data }: { title: string; data?: Record<string, unknown> }) {
  const keys = Object.keys(data ?? {})
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {keys.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing</p>
      ) : (
        <dl className="space-y-1 text-sm">
          {Object.entries(data ?? {}).map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="min-w-28 text-muted-foreground">{k}</dt>
              <dd className="break-all">{show(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export function AuditDetailDrawer({ entry, onClose }: { entry: AuditEntry | null; onClose: () => void }) {
  if (!entry) {
    return null
  }
  return (
    <aside
      role="dialog"
      aria-label="Audit entry details"
      className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-border bg-white p-5 shadow-xl"
    >
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold">{entry.action} - {entry.object_type}</h2>
          <p className="text-sm text-muted-foreground">{entry.object_repr}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close details" className="rounded p-1 hover:bg-muted">
          <X className="h-5 w-5" />
        </button>
      </div>
      <dl className="mb-4 space-y-1 text-sm">
        <div className="flex gap-2"><dt className="min-w-28 text-muted-foreground">When</dt><dd>{new Date(entry.created_at).toLocaleString(intlLocale())}</dd></div>
        <div className="flex gap-2"><dt className="min-w-28 text-muted-foreground">Who</dt><dd>{entry.user_name || entry.user_username || 'System'}</dd></div>
        <div className="flex gap-2"><dt className="min-w-28 text-muted-foreground">IP address</dt><dd>{entry.ip_address ?? '-'}</dd></div>
        <div className="flex gap-2"><dt className="min-w-28 text-muted-foreground">Request ID</dt><dd>{entry.request_id || '-'}</dd></div>
        <div className="flex gap-2"><dt className="min-w-28 text-muted-foreground">Device</dt><dd className="break-all">{entry.user_agent || '-'}</dd></div>
      </dl>
      <div className="space-y-4">
        <Pane title="Before" data={entry.changes.before} />
        <Pane title="After" data={entry.changes.after} />
        {entry.changes.extra && Object.keys(entry.changes.extra).length > 0 && (
          <Pane title="Details" data={entry.changes.extra} />
        )}
      </div>
    </aside>
  )
}
