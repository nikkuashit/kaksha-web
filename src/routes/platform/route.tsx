/**
 * /platform: the company console shell. A layout route, so the sidebar and top bar stay mounted while only the page
 * below them (the Outlet) changes when moving between console screens.
 */
import { createFileRoute, Outlet } from '@tanstack/react-router'
import { PlatformLayout } from '../../components/layouts/PlatformLayout'

export const Route = createFileRoute('/platform')({
  component: () => (
    <PlatformLayout>
      <Outlet />
    </PlatformLayout>
  ),
})
