import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { ParentLayout } from '../layouts/ParentLayout'
import { ErrorState } from '../ui/error-state'
import { SkeletonCard } from '../ui/loading-skeleton'

/** Shared shell for the parent's per-child detail pages. */
export function ChildSubPage({
  childId,
  title,
  isLoading,
  isError,
  onRetry,
  children,
}: {
  childId: string
  title: string
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  children: ReactNode
}) {
  return (
    <ParentLayout>
      <div className="space-y-6">
        <Link
          to="/parent/child/$childId"
          params={{ childId }}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to child
        </Link>
        <h1 className="text-2xl font-bold">{title}</h1>
        {isLoading ? (
          <SkeletonCard />
        ) : isError ? (
          <ErrorState title={`Could not load ${title.toLowerCase()}`} description="Please try again." onRetry={onRetry} />
        ) : (
          children
        )}
      </div>
    </ParentLayout>
  )
}
