/**
 * Short, dismissible guide hints on the key first screens of each demo role.
 * Matches on the current path, so the pages themselves stay untouched. A hint
 * stays dismissed (localStorage) until the session is cleared.
 */
import { useState } from 'react'
import { Lightbulb, X } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '../ui/alert'
import { Button } from '../ui/button'
import { dismissHint, isHintDismissed } from '../../lib/demo'
import { useDemoSession } from './useDemoSession'
import { hintFor } from './demoHints'

export function DemoGuideHints({ pathname }: { pathname: string }) {
  const { isDemo, role } = useDemoSession()
  const [, force] = useState(0)
  const hint = isDemo ? hintFor(role, pathname) : undefined
  if (!hint || isHintDismissed(hint.id)) {
    return null
  }
  const close = () => {
    dismissHint(hint.id)
    force((n) => n + 1)
  }
  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm" data-testid="demo-hint">
      <Alert className="shadow-lg border-amber-300 bg-amber-50 text-amber-950">
        <Lightbulb aria-hidden="true" />
        <AlertTitle className="line-clamp-none pr-6">{hint.title}</AlertTitle>
        <AlertDescription className="text-amber-900">
          <p>{hint.body}</p>
          <Button type="button" size="xs" variant="outline" onClick={close}>
            Got it
          </Button>
        </AlertDescription>
        <button
          type="button"
          aria-label="Dismiss hint"
          onClick={close}
          className="absolute right-2 top-2 rounded p-1 hover:bg-amber-100"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </Alert>
    </div>
  )
}
