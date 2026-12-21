/**
 * AdmissionCredentialsModal Component
 * Displays credentials for both student and parent(s) after successful admission
 */

import { intlLocale } from '@/lib/locale'
import { useState } from 'react'
import {
  X,
  Copy,
  Check,
  GraduationCap,
  Users,
  MessageSquare,
  Mail,
  Download,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useBranding, getPortalUrl } from '@/lib/branding'
import type { AdmissionResponse } from '../../../services/api/academicsApi'

interface AdmissionCredentialsModalProps {
  isOpen: boolean
  onClose: () => void
  admissionData: AdmissionResponse | null
}

export function AdmissionCredentialsModal({
  isOpen,
  onClose,
  admissionData,
}: AdmissionCredentialsModalProps) {
  const { schoolName } = useBranding()
  const [showStudentPassword, setShowStudentPassword] = useState(false)
  const [showParentPasswords, setShowParentPasswords] = useState<Record<number, boolean>>({})
  const [copiedField, setCopiedField] = useState<string | null>(null)

  if (!isOpen || !admissionData) {return null}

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

  const generateSMSMessage = (
    type: 'student' | 'parent',
    username: string,
    password: string,
    name: string
  ) => {
    const loginUrl = getPortalUrl()
    return `Welcome to ${schoolName}!

${type === 'student' ? 'Student' : 'Parent'} Login Credentials for ${name}:
Username: ${username}
Password: ${password}

Please change your password after first login.
Login at: ${loginUrl}`
  }

  // New parent credentials (not existing accounts)
  const newParentCreds = admissionData.parent_credentials?.filter(p => !p.existing_account) || []
  const hasNewParents = newParentCreds.length > 0

  const downloadCredentials = () => {
    const lines: string[] = [
      `${schoolName} - Admission Credentials`,
      '=' .repeat(40),
      '',
      'STUDENT CREDENTIALS',
      '-'.repeat(20),
      `Name: ${admissionData.first_name} ${admissionData.last_name}`,
      `Admission No: ${admissionData.admission_number}`,
      `Username: ${admissionData.student_credentials.username}`,
      `Password: ${admissionData.student_credentials.password}`,
      '',
    ]

    for (const parent of newParentCreds) {
      lines.push(
        'PARENT CREDENTIALS',
        '-'.repeat(20),
        `Name: ${parent.name}`,
        `Relation: ${parent.relation}`,
        `Phone: ${parent.phone}`,
        `Username: ${parent.username || 'N/A'}`,
        `Password: ${parent.password || 'N/A'}`,
        ''
      )
    }

    lines.push(
      '-'.repeat(40),
      'Please change passwords after first login.',
      `Generated on: ${new Date().toLocaleString(intlLocale())}`
    )

    const content = lines.join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `admission_credentials_${admissionData.admission_number}.txt`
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
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">Admission Successful!</h2>
              <p className="text-sm text-muted-foreground">
                {admissionData.first_name} {admissionData.last_name} has been admitted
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
        <div className="px-6 py-4 overflow-y-auto max-h-[calc(90dvh-280px)] space-y-4">
          {/* Student Credentials */}
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h4 className="font-medium text-green-800">Student Credentials</h4>
                <p className="text-sm text-green-700">
                  {admissionData.first_name} {admissionData.last_name} • {admissionData.admission_number}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Username */}
              <div>
                <label className="text-xs font-medium text-green-700 uppercase tracking-wide">
                  Username
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-white border border-green-200 rounded-md text-sm font-mono">
                    {admissionData.student_credentials.username}
                  </code>
                  <button
                    onClick={() => copyToClipboard(admissionData.student_credentials.username, 'student-username')}
                    className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                    title="Copy username"
                  >
                    {copiedField === 'student-username' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-green-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="text-xs font-medium text-green-700 uppercase tracking-wide">
                  Password
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 bg-white border border-green-200 rounded-md text-sm font-mono">
                    {showStudentPassword ? admissionData.student_credentials.password : '••••••••'}
                  </code>
                  <button
                    onClick={() => setShowStudentPassword(!showStudentPassword)}
                    className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                    title={showStudentPassword ? 'Hide password' : 'Show password'}
                  >
                    {showStudentPassword ? (
                      <EyeOff className="w-4 h-4 text-green-600" />
                    ) : (
                      <Eye className="w-4 h-4 text-green-600" />
                    )}
                  </button>
                  <button
                    onClick={() => copyToClipboard(admissionData.student_credentials.password, 'student-password')}
                    className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                    title="Copy password"
                  >
                    {copiedField === 'student-password' ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-green-600" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-green-200">
              <button
                onClick={() => copyToClipboard(
                  generateSMSMessage(
                    'student',
                    admissionData.student_credentials.username,
                    admissionData.student_credentials.password,
                    `${admissionData.first_name} ${admissionData.last_name}`
                  ),
                  'student-sms'
                )}
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-green-700 bg-green-100 hover:bg-green-200 rounded-lg transition-colors"
              >
                {copiedField === 'student-sms' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5" />
                )}
                Copy SMS Message
              </button>
              {admissionData.email && (
                <a
                  href={`mailto:${admissionData.email}?subject=Your ${schoolName} Student Login Credentials&body=${encodeURIComponent(generateSMSMessage('student', admissionData.student_credentials.username, admissionData.student_credentials.password, `${admissionData.first_name} ${admissionData.last_name}`))}`}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Send Email
                </a>
              )}
            </div>
          </div>

          {/* Parent Credentials (for each newly created parent) */}
          {newParentCreds.map((parent, idx) => (
            <div key={parent.parent_id} className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-medium text-purple-800">Parent Credentials</h4>
                  <p className="text-sm text-purple-700">
                    {parent.name} ({parent.relation}) • {parent.phone}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Username */}
                <div>
                  <label className="text-xs font-medium text-purple-700 uppercase tracking-wide">
                    Username
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 bg-white border border-purple-200 rounded-md text-sm font-mono">
                      {parent.username}
                    </code>
                    <button
                      onClick={() => copyToClipboard(parent.username || '', `parent-username-${idx}`)}
                      className="p-2 hover:bg-purple-100 rounded-lg transition-colors"
                      title="Copy username"
                    >
                      {copiedField === `parent-username-${idx}` ? (
                        <Check className="w-4 h-4 text-purple-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-purple-600" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="text-xs font-medium text-purple-700 uppercase tracking-wide">
                    Password
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <code className="flex-1 px-3 py-2 bg-white border border-purple-200 rounded-md text-sm font-mono">
                      {showParentPasswords[idx] ? parent.password : '••••••••'}
                    </code>
                    <button
                      onClick={() => setShowParentPasswords(prev => ({ ...prev, [idx]: !prev[idx] }))}
                      className="p-2 hover:bg-purple-100 rounded-lg transition-colors"
                      title={showParentPasswords[idx] ? 'Hide password' : 'Show password'}
                    >
                      {showParentPasswords[idx] ? (
                        <EyeOff className="w-4 h-4 text-purple-600" />
                      ) : (
                        <Eye className="w-4 h-4 text-purple-600" />
                      )}
                    </button>
                    <button
                      onClick={() => copyToClipboard(parent.password || '', `parent-password-${idx}`)}
                      className="p-2 hover:bg-purple-100 rounded-lg transition-colors"
                      title="Copy password"
                    >
                      {copiedField === `parent-password-${idx}` ? (
                        <Check className="w-4 h-4 text-purple-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-purple-600" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-purple-200">
                <button
                  onClick={() => copyToClipboard(
                    generateSMSMessage(
                      'parent',
                      parent.username || '',
                      parent.password || '',
                      parent.name
                    ),
                    `parent-sms-${idx}`
                  )}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-100 hover:bg-purple-200 rounded-lg transition-colors"
                >
                  {copiedField === `parent-sms-${idx}` ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  Copy SMS Message
                </button>
              </div>
            </div>
          ))}

          {/* No parent created notice */}
          {!hasNewParents && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-sm text-gray-600">
                {admissionData.parent_credentials?.length
                  ? 'Parent was linked from an existing account. No new credentials were generated.'
                  : 'No parent account was created during this admission. You can link a parent from the student\'s profile later.'
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-muted/30">
          <button
            onClick={downloadCredentials}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-foreground bg-muted hover:bg-muted/80 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Credentials
          </button>

          <button
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
