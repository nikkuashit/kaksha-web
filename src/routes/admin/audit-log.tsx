/**
 * Admin Audit Log: who changed what and when (school admin only).
 */
import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Download, ScrollText } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { AuditDetailDrawer } from '../../components/admin/audit/AuditDetailDrawer'
import { useAuditLog } from '../../hooks/useAudit'
import { auditService, exportErrorMessage, type AuditEntry, type AuditFilters } from '../../services/api/auditApi'

export const Route = createFileRoute('/admin/audit-log')({
  component: AuditLogPage,
})

const ACTIONS = ['create', 'update', 'delete', 'publish', 'unpublish', 'decision', 'status_change', 'issue', 'revoke', 'bulk', 'login', 'login_failed', 'logout', 'password_change']
const PAGE_SIZE = 25

function AuditLogPage() {
  const [draft, setDraft] = useState<AuditFilters>({})
  const [filters, setFilters] = useState<AuditFilters>({})
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AuditEntry | null>(null)
  const [exporting, setExporting] = useState(false)

  const { data, isLoading, isError } = useAuditLog({ ...filters, page, page_size: PAGE_SIZE })
  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  const set = (key: keyof AuditFilters, value: string) => setDraft((d) => ({ ...d, [key]: value }))
  const apply = (e: React.FormEvent) => {
    e.preventDefault()
    setFilters(draft)
    setPage(1)
  }
  const reset = () => {
    setDraft({})
    setFilters({})
    setPage(1)
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const blob = await auditService.exportCsv(filters)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'audit-log.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(await exportErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const inputClass = 'rounded-md border border-border bg-white px-2 py-1.5 text-sm'

  return (
    <AdminLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText className="h-6 w-6" />
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Audit log</h1>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-white px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        <form onSubmit={apply} className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-white p-4 md:grid-cols-4">
          <input aria-label="Search" placeholder="Search" className={inputClass} value={draft.search ?? ''} onChange={(e) => set('search', e.target.value)} />
          <select aria-label="Action" className={inputClass} value={draft.action ?? ''} onChange={(e) => set('action', e.target.value)}>
            <option value="">All actions</option>
            {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input aria-label="Object type" placeholder="Object type (e.g. Student)" className={inputClass} value={draft.object_type ?? ''} onChange={(e) => set('object_type', e.target.value)} />
          <input aria-label="Object ID" placeholder="Object ID" className={inputClass} value={draft.object_id ?? ''} onChange={(e) => set('object_id', e.target.value)} />
          <input aria-label="User ID" placeholder="User profile ID" className={inputClass} value={draft.user ?? ''} onChange={(e) => set('user', e.target.value)} />
          <input aria-label="From date" type="date" className={inputClass} value={draft.date_from ?? ''} onChange={(e) => set('date_from', e.target.value)} />
          <input aria-label="To date" type="date" className={inputClass} value={draft.date_to ?? ''} onChange={(e) => set('date_to', e.target.value)} />
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">Apply</button>
            <button type="button" onClick={reset} className="rounded-md border border-border px-3 py-1.5 text-sm">Reset</button>
          </div>
        </form>

        {isError && <p className="text-sm text-destructive">Could not load the audit log.</p>}

        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Who</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Object</th>
                <th className="px-3 py-2">IP address</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">Loading...</td></tr>}
              {data && data.results.length === 0 && (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">No entries match.</td></tr>
              )}
              {data?.results.map((e) => (
                <tr key={e.id} className="cursor-pointer border-t border-border hover:bg-muted/50" onClick={() => setSelected(e)}>
                  <td className="whitespace-nowrap px-3 py-2">{new Date(e.created_at).toLocaleString(intlLocale())}</td>
                  <td className="px-3 py-2">{e.user_name || e.user_username || 'System'}</td>
                  <td className="px-3 py-2">{e.action}</td>
                  <td className="px-3 py-2">{e.object_type}{e.object_repr ? `: ${e.object_repr}` : ''}</td>
                  <td className="px-3 py-2">{e.ip_address ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span>{data ? `${data.count} entries` : ''}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-50">Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-border px-3 py-1 disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>
      <AuditDetailDrawer entry={selected} onClose={() => setSelected(null)} />
    </AdminLayout>
  )
}
