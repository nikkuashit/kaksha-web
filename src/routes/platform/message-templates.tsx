/** /platform/message-templates: the owner approves the WhatsApp, SMS and voice messages Kaksha sends. */
import { createFileRoute } from '@tanstack/react-router'
import { MessageTemplatesPage } from '../../components/templates/MessageTemplatesPage'

export const Route = createFileRoute('/platform/message-templates')({
  component: () => (
    <MessageTemplatesPage />
  ),
})
