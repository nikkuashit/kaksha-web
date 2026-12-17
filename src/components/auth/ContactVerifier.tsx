/**
 * "Send code" / "Enter the code" for one contact detail (email or mobile) on the sign-up form.
 * The proof (a token from the API) goes up through onToken; changing the detail afterwards throws the proof away.
 * The server enforces every limit (wait between sends, sends per hour, wrong guesses); this only shows the reason.
 */
import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { signupService, type VerifyChannel } from '../../services/api/signupApi'

interface Props {
  channel: VerifyChannel
  /** What the person typed: the email address or the mobile number. */
  target: string
  /** False until the field itself looks complete (the button stays off). */
  ready: boolean
  codeLength?: number
  onToken: (token: string | null) => void
}

const WHAT: Record<VerifyChannel, { noun: string; sentTo: string }> = {
  email: { noun: 'email address', sentTo: 'We emailed a code to' },
  phone: { noun: 'mobile number', sentTo: 'We sent an SMS code to' },
}

function reason(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
  return typeof detail === 'string' && detail ? detail : fallback
}

export function ContactVerifier({ channel, target, ready, codeLength = 6, onToken }: Props) {
  const [phase, setPhase] = useState<'idle' | 'sent' | 'verified'>('idle')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [wait, setWait] = useState(0)
  const verifiedFor = useRef<string | null>(null)
  const what = WHAT[channel]

  // A different address or number needs its own code: drop the old proof and start again.
  useEffect(() => {
    if (verifiedFor.current !== null && verifiedFor.current !== target) {
      verifiedFor.current = null
      onToken(null)
    }
    if (verifiedFor.current === null) {
      setPhase('idle')
      setCode('')
      setMessage(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  useEffect(() => {
    if (wait <= 0) {return undefined}
    const timer = window.setTimeout(() => setWait((w) => w - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [wait])

  const send = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const out = await signupService.requestCode(channel, target)
      setPhase('sent')
      setWait(out.resend_after)
    } catch (error) {
      setMessage(reason(error, `We could not send a code to this ${what.noun}. Please check it and try again.`))
    } finally {
      setBusy(false)
    }
  }

  const check = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const token = await signupService.confirmCode(channel, target, code)
      verifiedFor.current = target
      setPhase('verified')
      onToken(token)
    } catch (error) {
      setMessage(reason(error, 'That code is not right. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'verified') {
    return (
      <p className="flex items-center gap-1 text-sm text-emerald-700" data-testid={`verified-${channel}`}>
        <CheckCircle2 className="w-4 h-4" aria-hidden /> Your {what.noun} is verified.
      </p>
    )
  }

  return (
    <div className="space-y-2" data-testid={`verify-${channel}`}>
      {phase === 'idle' && (
        <button type="button" onClick={() => void send()} disabled={!ready || busy}
          className="text-sm font-medium text-primary underline disabled:opacity-50 disabled:no-underline">
          {busy ? 'Sending…' : `Send a code to verify your ${what.noun}`}
        </button>
      )}
      {phase === 'sent' && (
        <>
          <p className="text-sm text-muted-foreground">{what.sentTo} {target}. It is valid for a few minutes.</p>
          <div className="flex flex-wrap items-center gap-2">
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={codeLength + 4}
              aria-label={`${channel === 'email' ? 'Email' : 'Mobile'} verification code`}
              value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d\s-]/g, ''))}
              className="w-40 px-3 py-2 border border-border rounded-lg tracking-widest" placeholder="123456" />
            <button type="button" onClick={() => void check()}
              disabled={busy || code.replace(/\D/g, '').length !== codeLength}
              className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-50">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-label="Checking" /> : 'Verify'}
            </button>
            <button type="button" onClick={() => void send()} disabled={busy || wait > 0}
              className="text-sm text-primary underline disabled:opacity-50 disabled:no-underline">
              {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
            </button>
          </div>
        </>
      )}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
    </div>
  )
}
