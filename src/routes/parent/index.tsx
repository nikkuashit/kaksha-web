/**
 * Parent Dashboard Page
 * Main dashboard showing all children with their overview
 */

import { createFileRoute } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { useAuth } from '../../contexts/AuthContext'
import { useParentDashboard } from '../../hooks/useParentDashboard'
import { ChildCard } from '../../components/parent'
import { Loader2, AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export const Route = createFileRoute('/parent/')({
  component: ParentDashboardPage,
})

function ParentDashboardPage() {
  const { user } = useAuth()
  const { t } = useTranslation(['parent', 'common'])
  const { children, childrenCount, isLoading, isError, refetch } = useParentDashboard()

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-1">
            {t('parent:dashboard.welcome', { name: user?.first_name || t('parent:dashboard.parentFallback') })}
          </h1>
          <p className="text-blue-100">
            {t('parent:dashboard.subtitle')}
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" aria-hidden />
            <span className="sr-only" role="status">{t('common:loading')}</span>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" aria-hidden />
            <div>
              <h3 className="font-medium text-red-900">{t('parent:dashboard.loadError')}</h3>
              <p className="text-sm text-red-700 mt-1">{t('parent:dashboard.loadErrorBody')}</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-3 min-h-[44px] px-4 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
              >
                {t('common:retry')}
              </button>
            </div>
          </div>
        )}

        {/* Children List */}
        {!isLoading && !isError && (
          <>
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-1">
                {t('parent:dashboard.myChildren')}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t('parent:dashboard.childCount', { count: childrenCount })}
              </p>
            </div>

            {children.length === 0 ? (
              <div className="bg-muted/50 border border-border rounded-lg p-12 text-center">
                <p className="text-muted-foreground">
                  {t('parent:dashboard.empty')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {children.map((child) => (
                  <ChildCard
                    key={child.id}
                    child={child}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </ParentLayout>
  )
}
