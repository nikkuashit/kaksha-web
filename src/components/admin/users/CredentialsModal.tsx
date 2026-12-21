/**
 * CredentialsModal Component
 * Displays generated credentials after user creation
 * Allows copying credentials and provides SMS-ready format
 */

import { schoolTodayIso } from '@/lib/locale'
import { useState } from 'react'
import {
  X,
  Copy,
  Check,
  MessageSquare,
  Mail,
  Download,
  Eye,
  EyeOff,
  User,
  Key,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useBranding, getPortalUrl } from '@/lib/branding'

export interface UserCredentials {
  username: string
  password: string
  name: string
  email?: string
  phone?: string
  role: string
}

interface CredentialsModalProps {
  isOpen: boolean
  onClose: () => void
  credentials: UserCredentials | UserCredentials[] | null
  title?: string
}

export function CredentialsModal({
  isOpen,
  onClose,
  credentials,
  title = 'User Credentials',
}: CredentialsModalProps) {
  const { schoolName } = useBranding()
  const [showPasswords, setShowPasswords] = useState<Record<number, boolean>>({})
  const [copiedField, setCopiedField] = useState<string | null>(null)

  if (!isOpen || !credentials) {return null}

  const credentialsList = Array.isArray(credentials) ? credentials : [credentials]
  const isBulk = credentialsList.length > 1

  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(fieldId)
      toast.success('Copied to clipboard')
      setTimeout(() => setCopiedField(null), 2000)
    } catch {
      toast.error('Failed to copy')
    }
  }

  const togglePassword = (index: number) => {
    setShowPasswords(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const generateSMSMessage = (cred: UserCredentials) => {
    return `Welcome to ${schoolName}! Your login credentials:
Username: ${cred.username}
Password: ${cred.password}
Please change your password after first login.
Login at: ${getPortalUrl()}`
  }

  const copyAllCredentials = async () => {
    const text = credentialsList.map(cred =>
      `${cred.name}\nUsername: ${cred.username}\nPassword: ${cred.password}\n`
    ).join('\n---\n\n')

    try {
      await navigator.clipboard.writeText(text)
      toast.success('All credentials copied!')
    } catch {
      toast.error('Failed to copy')
    }
  }

  const downloadAsCSV = () => {
    const headers = ['Name', 'Username', 'Password', 'Email', 'Phone', 'Role']
    const rows = credentialsList.map(cred => [
      cred.name,
      cred.username,
      cred.password,
      cred.email || '',
      cred.phone || '',
      cred.role
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `user_credentials_${schoolTodayIso()}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Credentials downloaded!')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-green-50 to-transparent">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Key className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground">
                {isBulk ? `${credentialsList.length} users created` : 'User created successfully'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Warning */}
        <div className="mx-6 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800">Save these credentials</p>
            <p className="text-xs text-amber-700 mt-0.5">
              Passwords are not stored and cannot be retrieved later. Make sure to save or share them now.
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90dvh-280px)]">
          {/* Bulk Actions */}
          {isBulk && (
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-border">
              <button
                onClick={copyAllCredentials}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors"
              >
                <Copy className="w-4 h-4" />
                Copy All
              </button>
              <button
                onClick={downloadAsCSV}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-muted hover:bg-muted/80 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download CSV
              </button>
            </div>
          )}

          {/* Credentials List */}
          <div className="space-y-4">
            {credentialsList.map((cred, index) => (
              <div
                key={index}
                className="p-4 bg-muted/30 rounded-lg border border-border"
              >
                {/* User Info Header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">{cred.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {cred.role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </p>
                  </div>
                </div>

                {/* Credentials Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Username */}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Username
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 bg-white border border-input rounded-md text-sm font-mono">
                        {cred.username}
                      </code>
                      <button
                        onClick={() => copyToClipboard(cred.username, `username-${index}`)}
                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                        title="Copy username"
                      >
                        {copiedField === `username-${index}` ? (
                          <Check className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Password
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 bg-white border border-input rounded-md text-sm font-mono">
                        {showPasswords[index] ? cred.password : '••••••••'}
                      </code>
                      <button
                        onClick={() => togglePassword(index)}
                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                        title={showPasswords[index] ? 'Hide password' : 'Show password'}
                      >
                        {showPasswords[index] ? (
                          <EyeOff className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <Eye className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>
                      <button
                        onClick={() => copyToClipboard(cred.password, `password-${index}`)}
                        className="p-2 hover:bg-muted rounded-lg transition-colors"
                        title="Copy password"
                      >
                        {copiedField === `password-${index}` ? (
                          <Check className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
                  <button
                    onClick={() => copyToClipboard(generateSMSMessage(cred), `sms-${index}`)}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors"
                  >
                    {copiedField === `sms-${index}` ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <MessageSquare className="w-3.5 h-3.5" />
                    )}
                    Copy SMS Message
                  </button>
                  {cred.email && (
                    <a
                      href={`mailto:${cred.email}?subject=Your ${schoolName} Login Credentials&body=${encodeURIComponent(generateSMSMessage(cred))}`}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Send Email
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-border bg-muted/30">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
