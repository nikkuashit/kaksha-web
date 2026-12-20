/**
 * Staff Profile Page
 * View and edit staff profile information
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_DISPLAY_NAMES } from '../../config/permissions'
import axios from 'axios'
import { employeeApi, getApiErrorMessage } from '../../services/api/hrApi'
import type { EmployeeProfile } from '../../types/hr.types'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  GraduationCap,
  Save,
  Loader2,
  Camera,
  AlertCircle,
} from 'lucide-react'

export const Route = createFileRoute('/staff/profile')({
  component: StaffProfile,
})

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  address: z.string().optional(),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
})

type ProfileFormData = z.infer<typeof profileSchema>

const ACCOUNTS_API = `${import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'}/accounts/users/me/`
const authHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function StaffProfile() {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<EmployeeProfile | null>(null)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone: user?.phone || '',
      address: '',
      bio: '',
    },
  })

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true)
      setError(null)
      try {
        const data = await employeeApi.getMyProfile()
        setProfile(data)
        // Address / bio live on the account profile, not the employee record
        let me: { first_name?: string; last_name?: string; phone?: string; address?: string; bio?: string } = {}
        try {
          me = (await axios.get(ACCOUNTS_API, { headers: authHeaders() })).data
        } catch (e) {
          console.error('Failed to load account profile:', e)
        }
        reset({
          first_name: me.first_name ?? user?.first_name ?? '',
          last_name: me.last_name ?? user?.last_name ?? '',
          phone: me.phone ?? user?.phone ?? '',
          address: me.address ?? '',
          bio: me.bio ?? '',
        })
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setError('Employee profile not found. Please contact your administrator.')
        } else {
          setError('Failed to load profile data')
        }
        console.error('Profile load error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [user, reset])

  const handleFormSubmit = async (data: ProfileFormData) => {
    setIsSubmitting(true)
    try {
      // The HR employee endpoint ignores these fields; persist via the account profile.
      await axios.patch(ACCOUNTS_API, data, { headers: authHeaders() })
      toast.success('Profile updated successfully')
      setIsEditing(false)
    } catch (err) {
      console.error('Failed to update profile:', err)
      toast.error(getApiErrorMessage(err, 'Failed to update profile. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const userRole = user?.role ? ROLE_DISPLAY_NAMES[user.role] : 'Staff'
  const userName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : 'Loading...'
  const userInitials = user
    ? `${user.first_name?.[0] || ''}${user.last_name?.[0] || user.username[0]}`
    : 'S'

  if (loading) {
    return (
      <StaffLayout>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      </StaffLayout>
    )
  }

  return (
    <StaffLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-muted-foreground mt-1">
            View and manage your profile information
          </p>
        </div>

        {error && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="text-amber-700 text-sm">{error}</span>
          </div>
        )}

        {/* Profile Card */}
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          {/* Cover & Avatar */}
          <div className="h-32 bg-gradient-to-r from-emerald-500 to-teal-600" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 mb-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-white p-1 shadow-lg">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={userName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-emerald-100 flex items-center justify-center">
                      <span className="text-2xl font-bold text-emerald-600">
                        {userInitials}
                      </span>
                    </div>
                  )}
                </div>
                <button className="absolute bottom-0 right-0 w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center text-white hover:bg-emerald-700 transition-colors">
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground">{userName}</h2>
                <p className="text-muted-foreground">{userRole}</p>
              </div>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="px-4 py-2 text-sm font-medium text-emerald-600 border border-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </button>
            </div>

            {/* Profile Form / View */}
            {isEditing ? (
              <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      First Name *
                    </label>
                    <input
                      type="text"
                      {...register('first_name')}
                      className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all ${
                        errors.first_name ? 'border-destructive' : 'border-input'
                      }`}
                    />
                    {errors.first_name && (
                      <p className="mt-1 text-sm text-destructive">
                        {errors.first_name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      {...register('last_name')}
                      className={`w-full px-4 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all ${
                        errors.last_name ? 'border-destructive' : 'border-input'
                      }`}
                    />
                    {errors.last_name && (
                      <p className="mt-1 text-sm text-destructive">
                        {errors.last_name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      {...register('phone')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Address
                    </label>
                    <input
                      type="text"
                      {...register('address')}
                      className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Bio
                  </label>
                  <textarea
                    {...register('bio')}
                    rows={3}
                    className="w-full px-4 py-2.5 border border-input rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all resize-none"
                    placeholder="Tell us about yourself..."
                  />
                  {errors.bio && (
                    <p className="mt-1 text-sm text-destructive">{errors.bio.message}</p>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {isSubmitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Employee ID</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile?.employee_code || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm font-medium text-foreground">
                        {user?.email || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p className="text-sm font-medium text-foreground">
                        {user?.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <p className="text-sm font-medium text-foreground capitalize">
                        {profile?.employment_status || '-'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile?.department_name || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <GraduationCap className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Designation</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile?.designation_name || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Join Date</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile?.joining_date
                          ? new Date(profile.joining_date).toLocaleDateString(intlLocale(), {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })
                          : '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Employment Type</p>
                      <p className="text-sm font-medium text-foreground capitalize">
                        {profile?.employment_type || '-'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Reports To */}
        {profile?.reports_to_name && (
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Reporting To</h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {profile.reports_to_name}
                </p>
                <p className="text-xs text-muted-foreground">Manager</p>
              </div>
            </div>
          </div>
        )}

        {/* Tenure Info */}
        {profile && (
          <div className="bg-white rounded-xl border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Tenure</h3>
            <div className="flex flex-wrap gap-4">
              {profile.tenure_years !== undefined && (
                <div className="px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <p className="text-lg font-bold text-emerald-700">
                    {profile.tenure_years} year(s)
                  </p>
                  <p className="text-xs text-emerald-600">Total Service</p>
                </div>
              )}
              <div className="px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-lg font-bold text-blue-700 capitalize">
                  {profile.employment_status || 'Active'}
                </p>
                <p className="text-xs text-blue-600">Current Status</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
