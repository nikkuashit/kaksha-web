/** /platform/revenue */
import { createFileRoute } from '@tanstack/react-router'
import { RevenuePage } from '../../components/platform/RevenuePage'

export const Route = createFileRoute('/platform/revenue')({
  component: () => (
    <RevenuePage />
  ),
})
