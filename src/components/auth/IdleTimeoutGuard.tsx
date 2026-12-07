/**
 * Mounted once in the root layout: signs a signed-in user out after a period of
 * inactivity (demo sessions are exempt) and shows the 2-minute warning dialog.
 */
import { useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from '../../contexts/AuthContext'
import { useIdleTimeout } from '../../hooks/useIdleTimeout'
import { useDemoSession } from '../demo/useDemoSession'
import { clearSession } from '../../lib/http'
import {
  formatMmSs,
  idleSignOutMessage,
  resolveIdleTimeoutMinutes,
  schoolIdleMinutes,
  setSignOutNotice,
} from '../../lib/idleSession'
import { Button } from '../ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog'

export function IdleTimeoutGuard() {
  const { user, isAuthenticated, logout } = useAuth()
  const { isDemo } = useDemoSession()
  const navigate = useNavigate()
  const minutes = resolveIdleTimeoutMinutes(schoolIdleMinutes(user))

  const expire = useCallback(async () => {
    setSignOutNotice(idleSignOutMessage(minutes))
    await logout() // blacklists the refresh token and clears the session
    navigate({ to: '/auth' })
  }, [logout, minutes, navigate])

  // Another tab already signed out (token blacklisted): just drop local state.
  const remoteSignOut = useCallback(() => {
    setSignOutNotice(idleSignOutMessage(minutes))
    clearSession()
    window.location.assign('/auth')
  }, [minutes])

  const { warning, secondsLeft, stay, signOutNow } = useIdleTimeout({
    enabled: isAuthenticated && !isDemo,
    timeoutMinutes: minutes,
    onExpire: expire,
    onRemoteSignOut: remoteSignOut,
  })

  if (!warning) {
    return null
  }
  return (
    <Dialog open onOpenChange={(open) => !open && stay()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you still there?</DialogTitle>
          <DialogDescription role="timer" aria-live="polite">
            You will be signed out in {formatMmSs(secondsLeft)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={signOutNow}>
            Sign out now
          </Button>
          <Button onClick={stay}>Stay signed in</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
