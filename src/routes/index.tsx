import { createFileRoute } from '@tanstack/react-router'
import { HomeTemplate } from '../components/templates/HomeTemplate'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { useSchoolTheme } from '../hooks/useSchoolTheme'
import { WorkingThemeCustomizer } from '../components/organisms/WorkingThemeCustomizer'
import { ThemeToggle } from '../components/atoms/ThemeToggle'
import { ThemeTest } from '../components/atoms/ThemeTest'

export const Route = createFileRoute('/')({
    component: HomePage,
})

function HomePage() {
    // Load school data for the home template
    const { data: schoolData, loading } = useTranslatedSchoolData('stvincentpallottikorba')

    // Apply school theme automatically when school data loads
    useSchoolTheme(schoolData)

    // Show loading state if needed
    if (loading || !schoolData) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                    <p className="mt-4 text-muted-foreground">Loading...</p>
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
            {import.meta.env['MODE'] === 'development' && <ThemeTest />}

            {/* Theme Customizer - For development/testing */}
            <WorkingThemeCustomizer />
        </>
    )
}