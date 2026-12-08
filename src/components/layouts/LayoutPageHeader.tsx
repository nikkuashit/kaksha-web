import type { ReactNode } from 'react'
import { PageHeader } from '../shared/PageHeader'

export interface LayoutHeaderProps {
  title?: string
  description?: string
  actions?: ReactNode
}

/** The optional page header (title / description / actions) that pages pass to a layout. */
export function LayoutPageHeader({ title, description, actions }: LayoutHeaderProps) {
  if (!title && !description && !actions) {
    return null
  }
  return (
    <PageHeader title={title ?? ''} description={description} className="mb-6">
      {actions}
    </PageHeader>
  )
}
