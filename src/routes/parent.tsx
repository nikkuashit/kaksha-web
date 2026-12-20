/**
 * /parent layout route: mounts the parent shell (sidebar, top bar, bottom tabs, session check) once, so it stays
 * in place while only the page below it (the Outlet) changes when moving between parent screens.
 */
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { ParentLayout } from '../components/layouts/ParentLayout'

export const Route = createFileRoute('/parent')({
  component: ParentRoot,
})

function ParentRoot() {
  return (
    <ParentLayout>
      <Outlet />
    </ParentLayout>
  )
}
