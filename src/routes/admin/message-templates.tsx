/** Platform owner: message templates (WhatsApp, SMS and voice) and their provider approval. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { MessageTemplatesPage } from '../../components/templates/MessageTemplatesPage'

export const Route = createFileRoute('/admin/message-templates')({
  component: () => (
    <AdminLayout>
      <MessageTemplatesPage />
    </AdminLayout>
  ),
})
