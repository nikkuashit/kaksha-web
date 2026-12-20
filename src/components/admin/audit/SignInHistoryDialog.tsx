import { intlLocale } from '@/lib/locale'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../ui/dialog'
import { useLoginHistory } from '../../../hooks/useAudit'

const LABELS: Record<string, string> = {
  login: 'Signed in',
  login_failed: 'Failed attempt',
  logout: 'Signed out',
  password_change: 'Password changed',
}

interface Props {
  user: { pk: number; first_name?: string; last_name?: string; username: string } | null
  onClose: () => void
}

export function SignInHistoryDialog({ user, onClose }: Props) {
  const { data, isLoading, isError } = useLoginHistory(user ? user.pk : null)
  const name = user ? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username : ''
  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sign-in history</DialogTitle>
          <DialogDescription>Last 50 sign-in events for {name}</DialogDescription>
        </DialogHeader>
        {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {isError && <p className="text-sm text-destructive">Could not load the sign-in history.</p>}
        {data && data.length === 0 && <p className="text-sm text-muted-foreground">No sign-in events recorded yet.</p>}
        {data && data.length > 0 && (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 pr-3">When</th>
                  <th className="py-1 pr-3">Event</th>
                  <th className="py-1 pr-3">IP address</th>
                  <th className="py-1">Device</th>
                </tr>
              </thead>
              <tbody>
                {data.map((e) => (
                  <tr key={e.id} className="border-t border-border">
                    <td className="py-1 pr-3 whitespace-nowrap">{new Date(e.created_at).toLocaleString(intlLocale())}</td>
                    <td className={`py-1 pr-3 ${e.action === 'login_failed' ? 'text-destructive' : ''}`}>
                      {LABELS[e.action] ?? e.action}
                    </td>
                    <td className="py-1 pr-3">{e.ip_address ?? '-'}</td>
                    <td className="py-1 max-w-[16rem] truncate" title={e.user_agent}>{e.user_agent || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
