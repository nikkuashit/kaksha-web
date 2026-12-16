/**
 * Admin Admissions Page
 * Student admission workflow with parent account linking
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  StudentAdmissionForm,
  AdmissionCredentialsModal,
} from '../../components/admin/admissions'
import { StudentImportWizard } from '../../components/admin/students'
import {
  academicsService,
  type Section,
  type AcademicYear,
  type AdmissionResponse,
} from '../../services/api/academicsApi'
import {
  GraduationCap,
  Users,
  FileText,
  TrendingUp,
  Loader2,
  AlertCircle,
  Upload,
} from 'lucide-react'

export const Route = createFileRoute('/admin/admissions')({
  component: AdmissionsPage,
})

function AdmissionsPage() {
  // Data states
  const [sections, setSections] = useState<Section[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [currentAcademicYear, setCurrentAcademicYear] = useState<AcademicYear | undefined>()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Admission state
  const [admissionResult, setAdmissionResult] = useState<AdmissionResponse | null>(null)
  const [showCredentialsModal, setShowCredentialsModal] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)

  // Stats (could be fetched from API)
  const [stats, setStats] = useState({
    totalAdmissions: 0,
    thisMonth: 0,
    pendingApprovals: 0,
  })

  // Fetch reference data
  const fetchReferenceData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [sectionsResponse, yearsResponse] = await Promise.all([
        academicsService.getSections({ is_active: true }),
        academicsService.getAcademicYears({ is_active: true }),
      ])

      setSections(sectionsResponse.results || [])
      setAcademicYears(yearsResponse.results || [])

      // Find current academic year
      const current = (yearsResponse.results || []).find(y => y.is_current)
      setCurrentAcademicYear(current)

      // Get admission stats (placeholder - would come from API)
      // For now, just count students
      try {
        const studentsResponse = await academicsService.getStudents({ page: 1 })
        setStats({
          totalAdmissions: studentsResponse.count || 0,
          thisMonth: Math.floor((studentsResponse.count || 0) * 0.1), // Placeholder
          pendingApprovals: 0,
        })
      } catch {
        // Stats are optional, don't fail the page
      }
    } catch (err) {
      console.error('Failed to fetch reference data:', err)
      setError('Failed to load admission form data. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReferenceData()
  }, [fetchReferenceData])

  const handleAdmissionSuccess = (response: AdmissionResponse) => {
    setAdmissionResult(response)
    setShowCredentialsModal(true)
    // Update stats
    setStats(prev => ({
      ...prev,
      totalAdmissions: prev.totalAdmissions + 1,
      thisMonth: prev.thisMonth + 1,
    }))
  }

  const handleCredentialsModalClose = () => {
    setShowCredentialsModal(false)
    setAdmissionResult(null)
  }

  const handleFormCancel = () => {
    // Could navigate away or show confirmation
  }

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading admission form...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4 text-center max-w-md">
            <div className="p-4 bg-destructive/10 rounded-full">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Failed to Load</h3>
              <p className="text-muted-foreground mt-1">{error}</p>
            </div>
            <button
              onClick={fetchReferenceData}
              className="px-4 py-2 text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Student Admission</h1>
            <p className="text-muted-foreground">
              Admit new students with automatic account creation and parent linking
            </p>
          </div>
          <button
            onClick={() => setIsImportOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 border border-border font-medium rounded-lg hover:bg-muted transition-colors"
          >
            <Upload className="w-5 h-5" />
            Import students
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <GraduationCap className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.totalAdmissions}</p>
                <p className="text-sm text-muted-foreground">Total Students</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats.thisMonth}</p>
                <p className="text-sm text-muted-foreground">This Month</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{sections.length}</p>
                <p className="text-sm text-muted-foreground">Active Sections</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-green-800">Quick Admission Process</h4>
              <p className="text-sm text-green-700 mt-1">
                Complete the form below to admit a new student. The system will automatically:
              </p>
              <ul className="text-sm text-green-700 mt-2 space-y-1 list-disc list-inside">
                <li>Generate a unique admission number</li>
                <li>Create student login credentials (username: student_[admission_no])</li>
                <li>Optionally create or link parent account</li>
                <li>Display credentials for you to share with the family</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Admission Form */}
        <StudentAdmissionForm
          sections={sections}
          academicYears={academicYears}
          currentAcademicYear={currentAcademicYear}
          onSuccess={handleAdmissionSuccess}
          onCancel={handleFormCancel}
        />

        {/* Credentials Modal */}
        <AdmissionCredentialsModal
          isOpen={showCredentialsModal}
          onClose={handleCredentialsModalClose}
          admissionData={admissionResult}
        />

        <StudentImportWizard isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} />
      </div>
    </AdminLayout>
  )
}
