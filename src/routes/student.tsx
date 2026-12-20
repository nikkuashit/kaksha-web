/**
 * /student layout route: mounts the student shell (sidebar, top bar, bottom tabs, session check) once, so it stays
 * in place while only the page below it (the Outlet) changes when moving between student screens.
 */
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { StudentLayout } from '../components/layouts/StudentLayout'

export const Route = createFileRoute('/student')({
  component: StudentRoot,
})

function StudentRoot() {
  return (
    <StudentLayout>
      <Outlet />
    </StudentLayout>
  )
}
