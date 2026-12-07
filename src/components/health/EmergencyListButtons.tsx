import { useState } from 'react'
import { toast } from 'sonner'
import { HeartPulse, Loader2 } from 'lucide-react'
import { healthApi } from '@/services/api/healthApi'

/** Per-class emergency list download (CSV or PDF). Admin / class teacher only on the API. */
export function EmergencyListButtons({ sectionId }: { sectionId: string }) {
  const [busy, setBusy] = useState<'csv' | 'pdf' | null>(null)
  const run = async (format: 'csv' | 'pdf') => {
    setBusy(format)
    try {
      const { blob, filename } = await healthApi.downloadEmergencyList(sectionId, format)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Could not download the emergency list.')
    } finally {
      setBusy(null)
    }
  }
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label="Emergency list">
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <HeartPulse className="w-4 h-4 text-red-600" />}
      <button type="button" className="text-xs underline" disabled={busy !== null} onClick={() => void run('pdf')}>
        Emergency list (PDF)
      </button>
      <button type="button" className="text-xs underline" disabled={busy !== null} onClick={() => void run('csv')}>
        CSV
      </button>
    </span>
  )
}
