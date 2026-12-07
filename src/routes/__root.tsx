import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import { DemoBanner } from '../components/demo/DemoBanner'
import { DemoGuideHints } from '../components/demo/DemoGuideHints'
import { IdleTimeoutGuard } from '../components/auth/IdleTimeoutGuard'

// Dev-only: the import.meta.env.DEV guard is statically replaced at build time,
// so the dynamic import (and the devtools chunk) is dropped from production.
const TanStackRouterDevtools = import.meta.env.DEV
    ? lazy(() =>
          import('@tanstack/router-devtools').then((m) => ({ default: m.TanStackRouterDevtools })),
      )
    : () => null

export const Route = createRootRoute({
    component: RootLayout,
})

function RootLayout() {
    const pathname = useRouterState({ select: (s) => s.location.pathname })
    return (
        <div className="relative flex size-full min-h-screen flex-col bg-background">
            <DemoBanner />
            <IdleTimeoutGuard />
            <Outlet />
            <DemoGuideHints pathname={pathname} />
            {import.meta.env.DEV && (
                <Suspense fallback={null}>
                    <TanStackRouterDevtools />
                </Suspense>
            )}
        </div>
    )
}
