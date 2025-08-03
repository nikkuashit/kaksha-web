import { createFileRoute } from '@tanstack/react-router'
import { HomeTemplate } from '../components/templates/HomeTemplate'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'

export const Route = createFileRoute('/')({
    component: HomePage,
})

function HomePage() {
    // Default to the main school for the root route with automatic translation
    const { data: schoolData, loading, error } = useTranslatedSchoolData('stvincentpallottikorba')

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

    return <HomeTemplate data={schoolData} currentSlug="" />
}