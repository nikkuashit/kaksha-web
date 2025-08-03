import { createRootRoute, Outlet, useLocation } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import Footer from '@/components/layout/Footer'

export const Route = createRootRoute({
    component: RootLayout,
})

function RootLayout() {
    const location = useLocation()
    const isHomePage = location.pathname === '/'
    
    return (
        <div className="relative flex size-full min-h-screen flex-col bg-background group/design-root overflow-x-hidden">
            <main className="flex-1">
                <Outlet />
            </main>

            {/* Only show footer on non-home pages since home has special scrolling */}
            {!isHomePage && <Footer />}

            {/* Router DevTools */}
            <TanStackRouterDevtools />
        </div>
    )
}