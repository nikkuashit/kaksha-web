import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'

export const Route = createRootRoute({
    component: RootLayout,
})

function RootLayout() {
    return (
        <div className="relative flex size-full min-h-screen flex-col bg-background">
            <Outlet />
            <TanStackRouterDevtools />
        </div>
    )
}
