/** /platform/audit: who did what in the company console (owner only). */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { AuditPage } from '../../components/platform/AuditPage'

export const Route = createFileRoute('/platform/audit')({
  component: () => (
    <PlatformLayout>
      <AuditPage />
    </PlatformLayout>
  ),
})
