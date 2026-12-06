import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { DemoBanner } from '../components/demo/DemoBanner'
import { DemoGuideHints } from '../components/demo/DemoGuideHints'

export const Route = createRootRoute({
    component: RootLayout,
})

function RootLayout() {
    const pathname = useRouterState({ select: (s) => s.location.pathname })
    return (
        <div className="relative flex size-full min-h-screen flex-col bg-background">
            <DemoBanner />
            <Outlet />
            <DemoGuideHints pathname={pathname} />
            <TanStackRouterDevtools />
        </div>
    )
}
