/** /platform/usage */
import { createFileRoute } from '@tanstack/react-router'
import { UsagePage } from '../../components/platform/UsagePage'

export const Route = createFileRoute('/platform/usage')({
  component: () => (
    <UsagePage />
  ),
})
