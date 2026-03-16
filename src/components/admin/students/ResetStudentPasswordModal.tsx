/**
 * ResetStudentPasswordModal Component
 * Modal for resetting student password with credential display
 */

import { useState } from 'react'
import { X, Copy, Check, Loader2 } from 'lucide-react'
import type { Student } from '../../../services/api/academicsApi'

interface ResetStudentPasswordModalProps {
  isOpen: boolean
  student: Student | null
  onClose: () => void
  onReset: (studentId: number) => Promise<{ username: string; password: string }>
}

export function ResetStudentPasswordModal({
  isOpen,
  student,
  onClose,
  onReset,
}: ResetStudentPasswordModalProps) {
  const [isResetting, setIsResetting] = useState(false)
  const [credentials, setCredentials] = useState<{ username: string; password: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const handleReset = async () => {
    if (!student) {return}

    setIsResetting(true)
    setError(null)
    try {
      const result = await onReset(student.id)
      setCredentials(result)
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Failed to reset password. Please try again.')
      }
    } finally {
      setIsResetting(false)
    }
  }

  const handleClose = () => {
    setCredentials(null)
    setError(null)
    onClose()
  }

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  if (!isOpen || !student) {return null}

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-xl font-semibold text-foreground">Reset Password</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-4">
          {!credentials ? (
            <>
              <p className="text-sm text-muted-foreground">
                Reset password for <span className="font-medium text-foreground">{student.first_name} {student.last_name}</span>?
              </p>
              <p className="text-sm text-muted-foreground">
                This will reset the password to the default format (username123) and the student will need to change it on next login.
              </p>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm text-green-800 font-medium">Password reset successfully!</p>
              </div>

              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">Username</p>
                    <p className="font-mono font-medium text-foreground">{credentials.username}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(credentials.username, 'username')}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Copy username"
                  >
                    {copiedField === 'username' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">New Password</p>
                    <p className="font-mono font-medium text-foreground">{credentials.password}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(credentials.password, 'password')}
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                    title="Copy password"
                  >
                    {copiedField === 'password' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  <strong>Note:</strong> The student will be prompted to change their password on next login.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
          <button
            onClick={handleClose}
            className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
          >
            {credentials ? 'Done' : 'Cancel'}
          </button>
          {!credentials && (
            <button
              onClick={handleReset}
              disabled={isResetting}
              className="px-6 py-2.5 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isResetting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isResetting ? 'Resetting...' : 'Reset Password'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
