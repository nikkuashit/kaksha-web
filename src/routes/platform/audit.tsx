/** /platform/audit: who did what in the company console (owner only). */
import { createFileRoute } from '@tanstack/react-router'
import { AuditPage } from '../../components/platform/AuditPage'

export const Route = createFileRoute('/platform/audit')({
  component: () => (
    <AuditPage />
  ),
})
