/**
 * "Demo" banner shown on every page while the visitor is signed in to the demo
 * school: switch role (re-signs in as another demo user, nothing carries over)
 * and "Create my school" (ends the demo session and opens the signup wizard).
 */
import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '../ui/button'
import {
  DEMO_ROLES,
  DEMO_ROLE_LABELS,
  endDemoSession,
  startDemoSession,
  type DemoRole,
} from '../../lib/demo'
import { useDemoSession } from './useDemoSession'

interface DemoBannerProps {
  /** Hard navigation (a full reload guarantees no previous role's data is kept). */
  onNavigate?: (path: string) => void
}

export function DemoBanner({ onNavigate = (path) => window.location.assign(path) }: DemoBannerProps) {
  const { isDemo, role } = useDemoSession()
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState<DemoRole | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!isDemo) {
    return null
  }

  const switchTo = async (next: DemoRole) => {
    setBusy(next)
    setError(null)
    try {
      const { path } = await startDemoSession(next)
      onNavigate(path)
    } catch {
      setError('Could not switch role. Please try again.')
      setBusy(null)
    }
  }

  const createSchool = () => {
    endDemoSession()
    onNavigate('/signup')
  }

  return (
    <div
      role="region"
      aria-label="Demo mode"
      className="bg-amber-400 text-amber-950 text-sm px-4 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
    >
      <span className="inline-flex items-center gap-2 font-medium">
        <Sparkles className="size-4" aria-hidden="true" />
        <strong>Demo</strong>
        <span>
          You are exploring Demo Academy as {DEMO_ROLE_LABELS[role]}. Changes are not saved and nothing is sent.
        </span>
      </span>

      <span className="inline-flex flex-wrap items-center gap-2">
        {picking ? (
          <span role="group" aria-label="Switch role" className="inline-flex flex-wrap items-center gap-1">
            {DEMO_ROLES.map((r) => (
              <Button
                key={r}
                type="button"
                size="xs"
                variant={r === role ? 'default' : 'outline'}
                disabled={busy !== null}
                aria-pressed={r === role}
                onClick={() => (r === role ? setPicking(false) : switchTo(r))}
              >
                {busy === r ? 'Switching...' : DEMO_ROLE_LABELS[r]}
              </Button>
            ))}
          </span>
        ) : (
          <Button type="button" size="xs" variant="outline" onClick={() => setPicking(true)}>
            Switch role
          </Button>
        )}
        <Button type="button" size="xs" onClick={createSchool}>
          Create my school
        </Button>
      </span>
      {error && <span role="status" className="w-full text-center text-red-900">{error}</span>}
    </div>
  )
}
