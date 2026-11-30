/**
 * Student Certificate Request Page
 *
 * Request a new certificate
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../../components/layouts/StudentLayout'
import {
  useCertificateTemplates,
  useCreateCertificateRequest,
} from '../../../hooks/useCertificates'
import { CertificateRequestForm } from '../../../components/certificates'
import { ArrowLeft, Award } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../../contexts/AuthContext'

export const Route = createFileRoute('/student/certificates/request')({
  component: StudentCertificateRequest,
})

function StudentCertificateRequest() {
  const navigate = useNavigate()
  const { data: templatesData, isLoading: templatesLoading } = useCertificateTemplates({
    is_active: true,
  })
  const createMutation = useCreateCertificateRequest()

  // The logged-in student's own record id (from the API user payload).
  const { user } = useAuth()
  const currentStudentId = user?.student_id || localStorage.getItem('studentId') || ''

  const templates = templatesData?.results ?? []

  const handleSubmit = async (data: { student: string; template: string; purpose: string }) => {
    try {
      const student = data.student || currentStudentId
      if (!student) {
        toast.error('Could not determine your student record. Please contact your school.')
        return
      }
      const payload = { ...data, student }

      await createMutation.mutateAsync(payload)
      toast.success('Certificate request submitted successfully')
      navigate({ to: '/student/certificates/my-requests' })
    } catch (error) {
      toast.error('Failed to submit request')
      console.error('Submit error:', error)
    }
  }

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate({ to: '/student/certificates/my-requests' })}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to My Requests
        </button>

        {/* Header */}
        <div className="bg-white rounded-lg border border-border p-6">
          <div className="flex items-center gap-3 mb-2">
            <Award className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Request Certificate</h1>
          </div>
          <p className="text-muted-foreground">
            Submit a request for a certificate. Your request will be reviewed by the administration.
          </p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h2 className="text-lg font-bold text-foreground mb-4">Certificate Details</h2>

          {templatesLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <CertificateRequestForm
              templates={templates}
              onSubmit={handleSubmit}
              isLoading={createMutation.isPending}
              currentStudentId={currentStudentId}
            />
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">Important Information</h3>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li>Requests are typically processed within 2-3 business days</li>
            <li>You will be notified once your certificate is ready</li>
            <li>Ensure the purpose is clearly stated for faster processing</li>
            <li>You can check the status of your request in "My Requests"</li>
          </ul>
        </div>
      </div>
    </StudentLayout>
  )
}
