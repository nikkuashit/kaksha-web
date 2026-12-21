/**
 * PDF Preview Modal
 * Generic modal that renders a generated PDF blob inline (iframe) with a
 * download action - reused by both ID Cards and Report Cards.
 */

import { useEffect, useMemo } from 'react'
import { X, Download, Loader2 } from 'lucide-react'

interface PdfPreviewModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  blob: Blob | null
  isLoading?: boolean
  downloadFilename: string
}

export function PdfPreviewModal({
  isOpen,
  onClose,
  title,
  blob,
  isLoading = false,
  downloadFilename,
}: PdfPreviewModalProps) {
  const objectUrl = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob])

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [objectUrl])

  if (!isOpen) return null

  const handleDownload = () => {
    if (!objectUrl) return
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = downloadFilename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!objectUrl}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={onClose}
              className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-muted/30">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : objectUrl ? (
            <iframe src={objectUrl} title={title} className="w-full h-full border-0" />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Failed to load preview
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
