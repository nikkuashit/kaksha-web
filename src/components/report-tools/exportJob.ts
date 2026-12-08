import type { ReportJob } from '@/services/api/reportToolsApi'

export type JobOutcome = 'downloaded' | 'queued' | 'failed'

/** What to do with a job the API just returned: download it, or tell the user it is waiting. */
export function jobOutcome(job: Pick<ReportJob, 'status' | 'download_url'>): JobOutcome {
  if (job.status === 'done' && job.download_url) {return 'downloaded'}
  if (job.status === 'failed') {return 'failed'}
  return 'queued'
}

/** Start a browser download for a signed file URL. */
export function startDownload(url: string) {
  const a = document.createElement('a')
  a.href = url
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

export const WATERMARK_MAX = 60
export const DEFAULT_WATERMARK = 'CONFIDENTIAL'
