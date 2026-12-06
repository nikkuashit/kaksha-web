/**
 * Body of the public /demo?role= page: signs in as the requested demo role and
 * hands the role's home path to `onReady` (the route navigates there).
 */
import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '../ui/button'
import { DEMO_ROLE_LABELS, parseDemoRole, startDemoSession } from '../../lib/demo'

export function DemoStarter({ role, onReady }: { role?: unknown; onReady: (path: string) => void }) {
  const demoRole = parseDemoRole(role)
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  const start = () => {
    setFailed(false)
    startDemoSession(demoRole)
      .then(({ path }) => onReady(path))
      .catch(() => setFailed(true))
  }

  useEffect(() => {
    if (started.current) {
      return
    }
    started.current = true
    start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="text-center space-y-3" role="status" aria-live="polite">
        {failed ? (
          <>
            <p className="font-medium">We could not open the demo right now.</p>
            <Button type="button" onClick={start}>Try again</Button>
          </>
        ) : (
          <>
            <Loader2 className="size-8 animate-spin text-primary mx-auto" aria-hidden="true" />
            <p className="text-muted-foreground">Opening Demo Academy as {DEMO_ROLE_LABELS[demoRole]}...</p>
          </>
        )}
      </div>
    </div>
  )
}
