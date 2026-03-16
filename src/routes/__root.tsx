import { createRootRoute, Outlet, useLocation } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import Footer from '@/components/layout/Footer'
import { SchoolMarquee } from '@/components/molecules/SchoolMarquee'
import { SchoolHeader } from '@/components/molecules/SchoolHeader'
import { EnhancedSchoolMenu } from '@/components/molecules/EnhancedSchoolMenu'
import { useTranslatedSchoolData } from '@/hooks/useTranslatedSchoolData'
import { useNavigationMenus } from '@/hooks/useNavigationMenus'
import { useMemo } from 'react'
import type { MenuItem } from '@/types/school.types'
import type { NavigationMenuItem } from '@/services/api/navigationMenuService'

export const Route = createRootRoute({
    component: RootLayout,
})

// Transform API menu items to frontend MenuItem format
function transformApiMenuToMenuItem(apiMenu: NavigationMenuItem): MenuItem {
    return {
        id: apiMenu.id,
        title: apiMenu.title,
        slug: apiMenu.slug,
        href: apiMenu.href || `/${apiMenu.slug}`,
        type: apiMenu.menu_type === 'external' ? 'page' : apiMenu.menu_type,
        showInNavigation: apiMenu.show_in_navigation,
        showInLandingPage: apiMenu.show_in_landing_page,
        order: apiMenu.display_order,
        icon: apiMenu.icon,
        description: apiMenu.description,
        isExternal: apiMenu.is_external,
        externalUrl: apiMenu.external_url,
        submenu: apiMenu.children?.map(transformApiMenuToMenuItem) || []
    }
}

function RootLayout() {
    const location = useLocation()
    const isHomePage = location.pathname === '/'

    // Get current slug for menu highlighting
    const currentSlug = isHomePage ? '' : location.pathname

    // Load school data for persistent header
    const { data: schoolData, loading: schoolLoading, error: schoolError } = useTranslatedSchoolData('stvincentpallottikorba')

    // Load navigation menus from API
    const { data: apiMenus, isLoading: menusLoading } = useNavigationMenus()

    // Merge API navigation with school data
    const mergedSchoolData = useMemo(() => {
        if (!schoolData) {return null}

        // If we have API menus, use them; otherwise fall back to schoolData menus
        const menuItems: MenuItem[] = apiMenus && apiMenus.length > 0
            ? apiMenus
                .filter((m: NavigationMenuItem) => m.parent === null && m.is_active)
                .sort((a: NavigationMenuItem, b: NavigationMenuItem) => a.display_order - b.display_order)
                .map(transformApiMenuToMenuItem)
            : schoolData.config.navigation.menu

        return {
            ...schoolData,
            config: {
                ...schoolData.config,
                navigation: {
                    ...schoolData.config.navigation,
                    menu: menuItems
                }
            }
        }
    }, [schoolData, apiMenus])

    const loading = schoolLoading || menusLoading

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
    if (schoolError || !mergedSchoolData) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <p className="text-destructive text-lg font-semibold">Error loading school data</p>
                    <p className="text-muted-foreground mt-2">{schoolError || 'No data available'}</p>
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
                    schoolName={mergedSchoolData.config.name || "St. Vincent Pallotti School"}
                    affiliationInfo="Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No. 3330106), School Code: 15244"
                />
                <EnhancedSchoolMenu
                    navigation={mergedSchoolData.config.navigation}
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