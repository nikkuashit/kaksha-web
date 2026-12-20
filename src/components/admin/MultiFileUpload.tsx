import { intlLocale } from '@/lib/locale'
import { useRef, useState } from 'react'
import {
  Upload,
  X,
  FileText,
  Image as ImageIcon,
  File,
  Paperclip,
  Edit2,
  Check,
  FileSpreadsheet,
  FileType,
} from 'lucide-react'
import { secureRandomId } from '../../lib/secureRandom'

export interface FileAttachment {
  id: string
  file?: File
  url?: string
  name: string
  title: string
  description: string
  type: string
  size: number
  isNew?: boolean
  needsEdit?: boolean
  created_at?: string
}

interface MultiFileUploadProps {
  attachments: FileAttachment[]
  onAttachmentsChange: (attachments: FileAttachment[]) => void
  disabled?: boolean
  label?: string
  helpText?: string
  maxFiles?: number
  acceptedTypes?: string
}

function getFileIcon(type: string) {
  if (type.startsWith('image/')) {return ImageIcon}
  if (type.includes('pdf')) {return FileType}
  if (type.includes('spreadsheet') || type.includes('excel') || type.includes('csv')) {return FileSpreadsheet}
  if (type.includes('document') || type.includes('word')) {return FileText}
  return File
}

function getFilePreview(attachment: FileAttachment): string | null {
  if (attachment.type.startsWith('image/')) {
    return attachment.url || (attachment.file ? URL.createObjectURL(attachment.file) : null)
  }
  return null
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) {return '0 Bytes'}
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))  } ${  sizes[i]}`
}

function generateId(): string {
  return secureRandomId(`file-${Date.now()}-`)
}

export function MultiFileUpload({
  attachments,
  onAttachmentsChange,
  disabled = false,
  label = 'Attachments',
  helpText = 'Upload documents, images, or other files',
  maxFiles = 10,
  acceptedTypes = '*/*'
}: MultiFileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ title: '', description: '' })

  const handleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) {return}

    const remainingSlots = maxFiles - attachments.length
    const filesToAdd = Array.from(files).slice(0, remainingSlots)

    const newAttachments: FileAttachment[] = filesToAdd.map(file => {
      const id = generateId()
      return {
        id,
        file,
        name: file.name,
        title: file.name.replace(/\.[^/.]+$/, ''), // Remove extension for title
        description: '',
        type: file.type,
        size: file.size,
        isNew: true,
        needsEdit: true // Flag to show edit form immediately
      }
    })

    onAttachmentsChange([...attachments, ...newAttachments])

    // Auto-start editing the first new file
    if (newAttachments.length > 0) {
      const firstNew = newAttachments[0]
      setEditingId(firstNew.id)
      setEditForm({
        title: firstNew.title,
        description: ''
      })
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemove = (id: string) => {
    onAttachmentsChange(attachments.filter(a => a.id !== id))
  }

  const startEditing = (attachment: FileAttachment) => {
    setEditingId(attachment.id)
    setEditForm({
      title: attachment.title,
      description: attachment.description
    })
  }

  const saveEditing = () => {
    if (!editingId) {return}

    onAttachmentsChange(
      attachments.map(a =>
        a.id === editingId
          ? { ...a, title: editForm.title, description: editForm.description }
          : a
      )
    )
    setEditingId(null)
    setEditForm({ title: '', description: '' })
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditForm({ title: '', description: '' })
  }

  const canAddMore = attachments.length < maxFiles

  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-2">
        <div className="flex items-center gap-2">
          <Paperclip className="w-4 h-4" />
          {label}
          <span className="text-muted-foreground font-normal">
            ({attachments.length}/{maxFiles})
          </span>
        </div>
      </label>

      {/* File Cards Grid */}
      {attachments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          {attachments.map(attachment => {
            const FileIcon = getFileIcon(attachment.type)
            const preview = getFilePreview(attachment)
            const isEditing = editingId === attachment.id

            return (
              <div
                key={attachment.id}
                className="bg-white border border-border rounded-lg overflow-hidden hover:border-primary/50 transition-colors"
              >
                {/* Preview or Icon */}
                <div className="relative h-28 bg-muted/30 flex items-center justify-center">
                  {preview ? (
                    <img
                      src={preview}
                      alt={attachment.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileIcon className="w-7 h-7 text-primary" />
                    </div>
                  )}

                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={() => handleRemove(attachment.id)}
                    disabled={disabled}
                    className="absolute top-2 right-2 p-1 bg-destructive text-white rounded-full hover:bg-destructive/90 transition-colors disabled:opacity-50"
                    title="Remove file"
                  >
                    <X className="w-3 h-3" />
                  </button>

                  {/* File type badge */}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/60 text-white text-xs rounded">
                    {attachment.type.split('/')[1]?.toUpperCase() || 'FILE'}
                  </span>
                </div>

                {/* Info Section */}
                <div className="p-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        placeholder="Title"
                        className="w-full px-2 py-1 text-sm border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        autoFocus
                      />
                      <textarea
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        placeholder="Description (optional)"
                        rows={2}
                        className="w-full px-2 py-1 text-sm border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                      />
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="p-1 text-muted-foreground hover:text-foreground rounded"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={saveEditing}
                          className="p-1 text-primary hover:text-primary/80 rounded"
                          title="Save"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm text-foreground truncate" title={attachment.title}>
                            {attachment.title || attachment.name}
                          </h4>
                          {attachment.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {attachment.description}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditing(attachment)}
                          disabled={disabled}
                          className="p-1 text-muted-foreground hover:text-primary rounded transition-colors flex-shrink-0"
                          title="Edit title & description"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <span>{formatFileSize(attachment.size)}</span>
                        {attachment.created_at && (
                          <>
                            <span>•</span>
                            <span>{new Date(attachment.created_at).toLocaleDateString(intlLocale())}</span>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upload Area */}
      {canAddMore && (
        <div className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
          <label className={`flex flex-col items-center justify-center py-4 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-2">
              <Upload className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm font-medium text-foreground mb-1">
              {attachments.length === 0 ? 'Add attachment' : 'Add another attachment'}
            </span>
            <span className="text-xs text-muted-foreground text-center">
              {helpText}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptedTypes}
              onChange={handleFilesSelect}
              disabled={disabled}
              className="hidden"
            />
          </label>
        </div>
      )}

      {!canAddMore && (
        <p className="text-xs text-muted-foreground text-center py-2">
          Maximum {maxFiles} files allowed
        </p>
      )}
    </div>
  )
}
