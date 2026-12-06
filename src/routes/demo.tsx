/**
 * Public /demo?role=principal|teacher|parent|student - signs the visitor in to
 * the Demo Academy sandbox as that role and opens the role's home page. Linked
 * from the marketing site; with no/unknown role it opens the principal view.
 */
import { createFileRoute } from '@tanstack/react-router'
import { DemoStarter } from '../components/demo/DemoStarter'
import { parseDemoRole, type DemoRole } from '../lib/demo'

export const Route = createFileRoute('/demo')({
  component: DemoPage,
  validateSearch: (search: Record<string, unknown>): { role: DemoRole } => ({
    role: parseDemoRole(search.role),
  }),
})

function DemoPage() {
  const { role } = Route.useSearch()
  // Hard navigation: AuthContext then boots from the freshly stored session, so a
  // previous visitor's role or data can never leak into the new one.
  return <DemoStarter role={role} onReady={(path) => window.location.replace(path)} />
}
