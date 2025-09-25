import { createFileRoute } from '@tanstack/react-router'
import { HomeTemplate } from '../components/templates/HomeTemplate'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { useSchoolTheme } from '../hooks/useSchoolTheme'
import { ThemeCustomizer } from '../components/organisms/ThemeCustomizer'
import { ThemeToggle } from '../components/atoms/ThemeToggle'
import { ThemeTest } from '../components/atoms/ThemeTest'

export const Route = createFileRoute('/')({
    component: HomePage,
})

function HomePage() {
    // Default to the main school for the root route with automatic translation
    const { data: schoolData, loading, error } = useTranslatedSchoolData('stvincentpallottikorba')

    // Apply school theme automatically when school data loads
    useSchoolTheme(schoolData)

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
        <>
            <HomeTemplate data={schoolData} currentSlug="" />

            {/* Theme Controls - Only show in development or for admin users */}
            <div className="fixed top-4 right-4 z-40 flex gap-2">
                <ThemeToggle />
            </div>

            {/* Theme Test - For debugging */}
            {process.env.NODE_ENV === 'development' && <ThemeTest />}

            {/* Theme Customizer - For development/testing */}
            {process.env.NODE_ENV === 'development' && <ThemeCustomizer />}
        </>
    )
}