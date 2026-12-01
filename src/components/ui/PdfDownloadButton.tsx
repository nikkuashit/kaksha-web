import { Download, Loader2 } from 'lucide-react'
import { Button } from './button'
import { usePdfDownload } from '@/lib/downloadPdf'

/** A button that downloads a PDF from a server-relative path using the auth header. */
export function PdfDownloadButton({
  path,
  filename,
  label,
  size = 'sm',
}: {
  path: string
  filename?: string
  label: string
  size?: 'sm' | 'default'
}) {
  const { run, isLoading } = usePdfDownload()
  return (
    <Button type="button" variant="outline" size={size} disabled={isLoading} onClick={() => void run(path, filename)}>
      {isLoading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Download className="w-4 h-4 mr-1" />}
      {label}
    </Button>
  )
}
