/**
 * /staff layout route: mounts the staff shell (sidebar, top bar, bottom tabs, session check) once, so it stays
 * in place while only the page below it (the Outlet) changes when moving between staff screens.
 */
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { StaffLayout } from '../components/layouts/StaffLayout'

export const Route = createFileRoute('/staff')({
  component: StaffRoot,
})

function StaffRoot() {
  return (
    <StaffLayout>
      <Outlet />
    </StaffLayout>
  )
}
