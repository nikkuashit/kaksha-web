/** /platform/message-templates: the owner approves the WhatsApp, SMS and voice messages Kaksha sends. */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'
import { MessageTemplatesPage } from '../../components/templates/MessageTemplatesPage'

export const Route = createFileRoute('/platform/message-templates')({
  component: () => (
    <PlatformLayout>
      <MessageTemplatesPage />
    </PlatformLayout>
  ),
})
