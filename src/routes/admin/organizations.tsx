/**
 * Platform Admin - Organizations
 * super_admin only: onboard new schools onto the platform, list existing tenants.
 */

import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Plus, X, Loader2, CheckCircle2, XCircle, ShieldAlert, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { useAuth } from '../../contexts/AuthContext'
import {
  tenantsService,
  type CreateOrganizationPayload,
  type Organization,
} from '../../services/api/tenantsApi'
import { OrganizationPricingModal } from '../../components/pricing/OrganizationPricingModal'

export const Route = createFileRoute('/admin/organizations')({
  component: OrganizationsPage,
})

const emptyForm: CreateOrganizationPayload = {
  name: '', slug: '', email: '', phone: '',
  school_name: '', school_email: '', school_phone: '',
  address_line1: '', city: '', state: '', postal_code: '',
}

function OrganizationsPage() {
  const { user } = useAuth()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState<CreateOrganizationPayload>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [managingOrg, setManagingOrg] = useState<Organization | null>(null)
  const queryClient = useQueryClient()

  const { data: organizations, isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => tenantsService.getOrganizations(),
    enabled: user?.role === 'super_admin',
  })

  if (user && user.role !== 'super_admin') {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <ShieldAlert className="w-12 h-12 text-destructive mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Only platform administrators can manage organizations.</p>
        </div>
      </AdminLayout>
    )
  }

  const handleChange = (field: keyof CreateOrganizationPayload, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await tenantsService.createOrganization(form)
      toast.success('Organization created successfully')
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setShowCreateModal(false)
      setForm(emptyForm)
    } catch (error) {
      toast.error('Failed to create organization - check the slug is unique')
      console.error(error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Organizations</h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Manage schools onboarded onto this platform
            </p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Organization
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Organization</th>
                    <th className="px-4 py-3 text-left font-semibold">Slug</th>
                    <th className="px-4 py-3 text-left font-semibold">School</th>
                    <th className="px-4 py-3 text-left font-semibold">Group</th>
                    <th className="px-4 py-3 text-left font-semibold">Subscription</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(organizations || []).map((org) => (
                    <tr key={org.id}>
                      <td className="px-4 py-3 font-medium">{org.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{org.slug}</td>
                      <td className="px-4 py-3">{org.school?.name || 'N/A'}</td>
                      <td className="px-4 py-3">
                        {org.group ? (
                          <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                            {org.group_name ?? String(org.group)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{org.subscription?.status || 'None'}</td>
                      <td className="px-4 py-3">
                        {org.is_active ? (
                          <span className="inline-flex items-center gap-1 text-green-600">
                            <CheckCircle2 className="w-4 h-4" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600">
                            <XCircle className="w-4 h-4" /> Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setManagingOrg(org)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-primary-foreground transition-colors"
                        >
                          <Settings2 className="w-4 h-4" />
                          Pricing &amp; Features
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
              {(organizations || []).length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Building2 className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No organizations yet. Create the first one.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90dvh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-border">
                <h2 className="text-xl font-semibold text-foreground">New Organization</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase">Organization</h3>
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="Organization name" value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="col-span-2 px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="Slug (subdomain, e.g. stmarys)" value={form.slug}
                    onChange={(e) => handleChange('slug', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                  <input required type="email" placeholder="Contact email" value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                </div>

                <h3 className="text-sm font-semibold text-muted-foreground uppercase pt-2">School Profile</h3>
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="School name" value={form.school_name}
                    onChange={(e) => handleChange('school_name', e.target.value)}
                    className="col-span-2 px-3 py-2 border border-border rounded-lg" />
                  <input required type="email" placeholder="School email" value={form.school_email}
                    onChange={(e) => handleChange('school_email', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="School phone" value={form.school_phone}
                    onChange={(e) => handleChange('school_phone', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="Address" value={form.address_line1}
                    onChange={(e) => handleChange('address_line1', e.target.value)}
                    className="col-span-2 px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="City" value={form.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="State" value={form.state}
                    onChange={(e) => handleChange('state', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                  <input required placeholder="Postal code" value={form.postal_code}
                    onChange={(e) => handleChange('postal_code', e.target.value)}
                    className="px-3 py-2 border border-border rounded-lg" />
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-sm font-medium border border-border rounded-lg">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50">
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Create Organization
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AdminLayout>

      {managingOrg && (
        <OrganizationPricingModal
          organization={managingOrg}
          onClose={() => setManagingOrg(null)}
        />
      )}
    </>
  )
}
