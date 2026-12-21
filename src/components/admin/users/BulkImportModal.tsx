/**
 * BulkImportModal Component
 * Allows bulk importing users from Excel file
 * Supports downloading templates and viewing import results
 */

import { useState, useRef } from 'react'
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Users,
  Briefcase,
  GraduationCap,
  MessageSquare,
} from 'lucide-react'
import { toast } from 'sonner'
import { authService } from '../../../services/api/authService'
import type { BulkImportResponse, BulkImportUser } from '../../../types/auth.types'
import { CredentialsModal, type UserCredentials } from './CredentialsModal'

type ImportRole = 'school_staff' | 'parent' | 'student'

interface BulkImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const ROLE_OPTIONS: { value: ImportRole; label: string; icon: typeof Users; description: string }[] = [
  {
    value: 'school_staff',
    label: 'Staff / Teachers',
    icon: Briefcase,
    description: 'Import teachers and staff members'
  },
  {
    value: 'parent',
    label: 'Parents',
    icon: Users,
    description: 'Import parent accounts'
  },
  {
    value: 'student',
    label: 'Students',
    icon: GraduationCap,
    description: 'Import student accounts'
  },
]

export function BulkImportModal({ isOpen, onClose, onSuccess }: BulkImportModalProps) {
  // Form state
  const [selectedRole, setSelectedRole] = useState<ImportRole>('school_staff')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [sendSms, setSendSms] = useState(false)

  // Process state
  const [isDownloading, setIsDownloading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [importResult, setImportResult] = useState<BulkImportResponse | null>(null)

  // Credentials modal
  const [showCredentials, setShowCredentials] = useState(false)
  const [createdCredentials, setCreatedCredentials] = useState<UserCredentials[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDownloadTemplate = async () => {
    setIsDownloading(true)
    try {
      const blob = await authService.downloadImportTemplate(selectedRole)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${selectedRole}_import_template.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Template downloaded!')
    } catch (error) {
      console.error('Failed to download template:', error)
      toast.error('Failed to download template')
    } finally {
      setIsDownloading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ]
      if (!validTypes.includes(file.type) && !file.name.endsWith('.xlsx')) {
        toast.error('Please select a valid Excel file (.xlsx)')
        return
      }
      setSelectedFile(file)
      setImportResult(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first')
      return
    }

    setIsUploading(true)
    setImportResult(null)

    try {
      const result = await authService.bulkImportUsers({
        file: selectedFile,
        role: selectedRole,
        send_sms: sendSms,
      })

      setImportResult(result)

      if (result.success && result.created_users) {
        // Convert to credentials format
        const credentials: UserCredentials[] = result.created_users.map((user: BulkImportUser) => ({
          username: user.username,
          password: user.password,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: selectedRole,
        }))
        setCreatedCredentials(credentials)
        toast.success(`Successfully imported ${result.success_count} users!`)
        onSuccess()
      } else {
        toast.error(result.message || 'Import failed')
      }
    } catch (error) {
      console.error('Import failed:', error)
      toast.error('Failed to import users')
    } finally {
      setIsUploading(false)
    }
  }

  const handleShowCredentials = () => {
    setShowCredentials(true)
  }

  const handleClose = () => {
    setSelectedFile(null)
    setImportResult(null)
    setCreatedCredentials([])
    onClose()
  }

  const resetImport = () => {
    setSelectedFile(null)
    setImportResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  if (!isOpen) {return null}

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/50" onClick={handleClose} />

        {/* Modal */}
        <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90dvh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-blue-50 to-transparent">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Bulk Import Users</h2>
                <p className="text-sm text-muted-foreground">Import multiple users from Excel</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-6 overflow-y-auto max-h-[calc(90dvh-180px)]">
            {/* Step 1: Select Role */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-foreground mb-3">1. Select User Type</h3>
              <div className="grid grid-cols-3 gap-3">
                {ROLE_OPTIONS.map((role) => {
                  const Icon = role.icon
                  const isSelected = selectedRole === role.value
                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => setSelectedRole(role.value)}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-input hover:border-primary/50'
                      }`}
                    >
                      <Icon className={`w-6 h-6 mb-2 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                      <p className="font-medium text-sm text-foreground">{role.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{role.description}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Step 2: Download Template */}
            <div className="mb-6 p-4 bg-muted/30 rounded-lg border border-border">
              <h3 className="text-sm font-medium text-foreground mb-2">2. Download Template</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Download the Excel template, fill in user data, then upload it.
              </p>
              <button
                onClick={handleDownloadTemplate}
                disabled={isDownloading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors disabled:opacity-50"
              >
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Download {selectedRole.replace('_', ' ')} Template
              </button>
            </div>

            {/* Step 3: Upload File */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-foreground mb-3">3. Upload Filled Template</h3>

              {/* File Drop Zone */}
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  selectedFile ? 'border-green-400 bg-green-50' : 'border-input hover:border-primary/50'
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mb-3" />
                    <p className="font-medium text-foreground">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        resetImport()
                      }}
                      className="mt-3 text-sm text-destructive hover:underline"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center cursor-pointer">
                    <Upload className="w-12 h-12 text-muted-foreground mb-3" />
                    <p className="font-medium text-foreground">Click to upload or drag and drop</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Excel files only (.xlsx)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* SMS Option */}
            <div className="mb-6 p-4 bg-muted/30 rounded-lg border border-border">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendSms}
                  onChange={(e) => setSendSms(e.target.checked)}
                  className="w-5 h-5 rounded border-input text-primary focus:ring-2 focus:ring-primary/50 mt-0.5"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">Send SMS Notifications</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Send login credentials via SMS to users with phone numbers (requires SMS service)
                  </p>
                </div>
              </label>
            </div>

            {/* Import Result */}
            {importResult && (
              <div className={`p-4 rounded-lg border ${
                importResult.success
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start gap-3">
                  {importResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className={`font-medium ${importResult.success ? 'text-green-800' : 'text-red-800'}`}>
                      {importResult.message}
                    </p>
                    <p className="text-sm mt-1 text-muted-foreground">
                      Total rows: {importResult.total_rows}
                      {importResult.success_count !== undefined && ` | Success: ${importResult.success_count}`}
                      {importResult.error_count !== undefined && importResult.error_count > 0 && ` | Errors: ${importResult.error_count}`}
                    </p>

                    {/* Show errors */}
                    {importResult.errors && importResult.errors.length > 0 && (
                      <div className="mt-3 max-h-40 overflow-y-auto">
                        <p className="text-sm font-medium text-red-700 mb-2">Errors:</p>
                        <ul className="space-y-1">
                          {importResult.errors.map((err, idx) => (
                            <li key={idx} className="text-xs text-red-600 flex items-start gap-2">
                              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                              <span>Row {err.row}: {err.field} - {err.message}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* View Credentials Button */}
                    {importResult.success && createdCredentials.length > 0 && (
                      <button
                        onClick={handleShowCredentials}
                        className="mt-3 flex items-center gap-2 px-4 py-2 text-sm font-medium text-green-700 bg-green-100 hover:bg-green-200 rounded-lg transition-colors"
                      >
                        View Generated Credentials
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-muted/30">
            <button
              onClick={handleClose}
              className="px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              {importResult?.success ? 'Close' : 'Cancel'}
            </button>

            {!importResult?.success && (
              <button
                onClick={handleUpload}
                disabled={!selectedFile || isUploading}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading && <Loader2 className="w-4 h-4 animate-spin" />}
                {isUploading ? 'Importing...' : 'Import Users'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Credentials Modal */}
      <CredentialsModal
        isOpen={showCredentials}
        onClose={() => setShowCredentials(false)}
        credentials={createdCredentials}
        title="Imported User Credentials"
      />
    </>
  )
}
