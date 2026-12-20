/**
 * Admin Certificate Templates Management
 *
 * Manage certificate templates configuration
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import {
  useCertificateTemplates,
  useDeleteCertificateTemplate,
} from '../../../hooks/useCertificates'
import { Settings, Plus, Edit2, Trash2, Eye, Loader2, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { CERTIFICATE_TYPE_LABELS } from '@/types/certificate.types'

import { useConfirm } from '@/components/ui/confirm-dialog'
import { ErrorState } from '@/components/ui/error-state'

export const Route = createFileRoute('/admin/certificates/templates')({
  component: CertificateTemplates,
})

function CertificateTemplates() {
  const { data, isLoading, isError, refetch } = useCertificateTemplates()
  const { confirm, dialog: confirmDialog } = useConfirm()
  const deleteMutation = useDeleteCertificateTemplate()
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)

  const templates = data?.results ?? []

  const handleDelete = async (id: string) => {
    if (!(await confirm({
      title: 'Delete this template?',
      description: 'The template will be permanently deleted. Existing issued certificates are not affected, but new certificates can no longer be created from it.',
      confirmLabel: 'Delete template',
      destructive: true,
    }))) {
      return
    }

    try {
      await deleteMutation.mutateAsync(id)
      toast.success('Template deleted successfully')
    } catch (error) {
      toast.error('Failed to delete template')
      console.error('Delete template error:', error)
    }
  }

  return (
    <AdminLayout>
      {confirmDialog}
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Certificate Templates</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Configure certificate templates with custom designs and content
            </p>
          </div>
          <button
            onClick={() => toast.info('Create template modal will be implemented')}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Template
          </button>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {/* Templates Grid */}
        {isError && !isLoading && (
          <ErrorState
            title="Could not load templates"
            description="Please check your connection and try again."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && templates.length === 0 && (
          <div className="bg-white rounded-lg border border-border p-12 text-center">
            <Settings className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Templates Found</h3>
            <p className="text-muted-foreground mb-4">
              Create your first certificate template to get started
            </p>
            <button
              onClick={() => toast.info('Create template modal will be implemented')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create Template
            </button>
          </div>
        )}

        {!isLoading && !isError && templates.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className={`bg-white rounded-lg border p-6 hover:shadow-md transition-shadow ${
                  template.is_active ? 'border-border' : 'border-gray-300 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">{template.name}</h3>
                      {template.is_active ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{template.certificate_type_display}</p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Type:</span>
                    <span className="font-medium text-foreground capitalize">
                      {CERTIFICATE_TYPE_LABELS[template.certificate_type]}
                    </span>
                  </div>
                  {template.validity_days && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Validity:</span>
                      <span className="font-medium text-foreground">{template.validity_days} days</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Status:</span>
                    <span className={`font-medium ${template.is_active ? 'text-green-600' : 'text-gray-600'}`}>
                      {template.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-border">
                  <button
                    onClick={() => toast.info('Preview modal will be implemented')}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-sm font-medium"
                  >
                    <Eye className="w-4 h-4" />
                    Preview
                  </button>
                  <button
                    onClick={() => toast.info('Edit template modal will be implemented')}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-sm font-medium"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(template.id)}
                    disabled={deleteMutation.isPending}
                    className="p-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
