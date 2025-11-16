import { createRootRoute, Outlet, useLocation } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import Footer from '@/components/layout/Footer'
import { SchoolMarquee } from '@/components/molecules/SchoolMarquee'
import { SchoolHeader } from '@/components/molecules/SchoolHeader'
import { EnhancedSchoolMenu } from '@/components/molecules/EnhancedSchoolMenu'
import { useTranslatedSchoolData } from '@/hooks/useTranslatedSchoolData'

export const Route = createRootRoute({
    component: RootLayout,
})

function RootLayout() {
    const location = useLocation()
    const isHomePage = location.pathname === '/'

    // Get current slug for menu highlighting
    // For home page, use empty string
    // For single level pages like /contact, use "contact"
    // For nested pages like /about/about-us, use the full path for proper matching
    const currentSlug = isHomePage ? '' : location.pathname

    // Load school data for persistent header
    const { data: schoolData, loading, error } = useTranslatedSchoolData('stvincentpallottikorba')

    // Show loading state for the entire app
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-muted-foreground">Loading school data...</p>
                </div>
            </div>
        )
    }

    // Show error state
    if (error || !schoolData) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <p className="text-destructive text-lg font-semibold">Error loading school data</p>
                    <p className="text-muted-foreground mt-2">{error || 'No data available'}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="relative flex size-full min-h-screen flex-col bg-background group/design-root overflow-x-hidden">
            {/* Persistent Header Components */}
            <header className="sticky top-0 z-50">
                <SchoolMarquee />
                <SchoolHeader
                    schoolName={schoolData.config.name || "St. Vincent Pallotti School"}
                    affiliationInfo="Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No. 3330106), School Code: 15244"
                />
                <EnhancedSchoolMenu
                    navigation={schoolData.config.navigation}
                    currentSlug={currentSlug}
                />
            </header>

            {/* Main Content Area */}
            <main className="flex-1">
                <Outlet />
            </main>

            {/* Footer - Always show now since header is persistent */}
            <Footer />

            {/* Router DevTools */}
            <TanStackRouterDevtools />
        </div>
    )
}