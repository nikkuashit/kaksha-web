/** System-wide notices shown at the top of every layout. Critical ones cannot be dismissed. */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertOctagon, AlertTriangle, Info, X, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useActiveBanners } from '@/hooks/useReportTools'
import type { BannerLevel } from '@/services/api/reportToolsApi'
import { readDismissed, visibleBanners, writeDismissed } from './bannerState'

const LEVEL: Record<BannerLevel, { box: string; icon: LucideIcon }> = {
  info: { box: 'bg-blue-50 border-blue-200 text-blue-900', icon: Info },
  warning: { box: 'bg-amber-50 border-amber-300 text-amber-900', icon: AlertTriangle },
  critical: { box: 'bg-red-50 border-red-300 text-red-900', icon: AlertOctagon },
}

export function SystemBannerStack() {
  const { t } = useTranslation('reportTools')
  const { user } = useAuth()
  const { data } = useActiveBanners()
  const [dismissed, setDismissed] = useState<string[]>(readDismissed)
  if (!user || !data) {return null}
  const banners = visibleBanners(data, dismissed)
  if (banners.length === 0) {return null}

  const dismiss = (id: string) => {
    const next = [...dismissed, id]
    setDismissed(next)
    writeDismissed(next)
  }
  return (
    <div className="space-y-px" data-testid="system-banners">
      {banners.map((b) => {
        const { box, icon: Icon } = LEVEL[b.level]
        return (
          <div key={b.id} role={b.level === 'critical' ? 'alert' : 'status'} className={`flex items-start gap-3 border-b px-4 py-2 text-sm ${box}`}>
            <Icon className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="flex-1">{b.message}</p>
            {b.dismissible && (
              <button type="button" onClick={() => dismiss(b.id)} aria-label={t('banner.dismiss')} className="p-0.5 rounded hover:bg-black/10">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
