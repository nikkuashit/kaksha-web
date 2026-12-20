/**
 * Student Profile Page
 * View and update personal profile information
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { housesApi } from '../../services/api/housesApi'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { useAuth } from '../../contexts/AuthContext'
import { useMyStudentProfile, useUpdateMyStudentProfile } from '../../hooks/useAcademics'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  GraduationCap,
  Building2,
  Users,
  Edit2,
  Save,
  X,
  Camera,
  Loader2,
} from 'lucide-react'

export const Route = createFileRoute('/student/profile')({
  component: StudentProfile,
})

function StudentProfile() {
  const { user } = useAuth()
  const { data: student, isLoading, error } = useMyStudentProfile()
  const updateStudent = useUpdateMyStudentProfile()
  const myHouse = useQuery({ queryKey: ['houses', 'my'], queryFn: () => housesApi.my(), retry: false })
  const house = myHouse.data?.children[0]?.house ?? null

  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    phone: '',
    address: '',
  })

  // Sync formData with fetched student data
  useEffect(() => {
    if (student) {
      setFormData({
        phone: student.phone || '',
        address: student.address_line1 || '',
      })
    }
  }, [student])

  if (isLoading) {
    return (
      <StudentLayout>
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-muted-foreground">Loading your profile...</p>
        </div>
      </StudentLayout>
    )
  }

  if (error || !student) {
    return (
      <StudentLayout>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold text-red-700">Error Loading Profile</h2>
          <p className="text-red-600 mt-1">
            {error instanceof Error ? error.message : 'Could not fetch your profile data.'}
          </p>
        </div>
      </StudentLayout>
    )
  }

  const handleSave = () => {
    updateStudent.mutate(
      {
        phone: formData.phone,
        address_line1: formData.address,
      },
      {
        onSuccess: () => {
          setIsEditing(false)
        },
      }
    )
  }

  const handleCancel = () => {
    setFormData({
      phone: student.phone || '',
      address: student.address_line1 || '',
    })
    setIsEditing(false)
  }

  // Reshaped data for display
  const displayData = {
    firstName: student.first_name,
    lastName: student.last_name,
    email: student.email || 'N/A',
    admissionNo: student.admission_number,
    rollNo: student.roll_number || 'N/A',
    class: student.grade_name || 'N/A',
    section: student.section_name || 'N/A',
    gender: student.gender || 'N/A',
    dateOfBirth: student.date_of_birth,
    // The following fields are not currently in the Student API but kept for UI completeness
    bloodGroup: student.blood_group || 'N/A',
    house: house?.name || 'N/A',
    academicYear: student.academic_year_name || 'N/A',
    admissionDate: student.admission_date || student.created_at,
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
            <p className="text-muted-foreground mt-1">View and manage your profile information</p>
          </div>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Edit2 className="w-4 h-4" />
              Edit Profile
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCancel}
                className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={updateStudent.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateStudent.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Changes
              </button>
            </div>
          )}
        </div>

        {/* Profile Header Card */}
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={`${displayData.firstName} ${displayData.lastName}`}
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold">
                    {displayData.firstName[0]}{displayData.lastName[0]}
                  </span>
                )}
              </div>
              {isEditing && (
                <button className="absolute bottom-0 right-0 p-2 bg-white rounded-full text-emerald-600 shadow-lg hover:bg-gray-100 transition-colors">
                  <Camera className="w-4 h-4" />
                </button>
              )}
            </div>
            <div>
              <h2 className="text-2xl font-bold">
                {displayData.firstName} {displayData.lastName}
              </h2>
              <p className="text-emerald-100 mt-1">
                Class {displayData.class}-{displayData.section} | Roll No: {displayData.rollNo}
              </p>
              <p className="text-emerald-100 text-sm mt-1">
                Admission No: {displayData.admissionNo}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-foreground">Personal Information</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground">First Name</label>
                  <p className="font-medium text-foreground">{displayData.firstName}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Last Name</label>
                  <p className="font-medium text-foreground">{displayData.lastName}</p>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Email
                </label>
                <p className="font-medium text-foreground">{displayData.email}</p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Phone
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                ) : (
                  <p className="font-medium text-foreground">{formData.phone}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Date of Birth
                  </label>
                  <p className="font-medium text-foreground">
                    {displayData.dateOfBirth ? new Date(displayData.dateOfBirth).toLocaleDateString(intlLocale(), {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }) : 'N/A'}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Gender</label>
                  <p className="font-medium text-foreground">{displayData.gender}</p>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Blood Group</label>
                <span className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                  {displayData.bloodGroup}
                </span>
              </div>

              <div>
                <label className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Address
                </label>
                {isEditing ? (
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                ) : (
                  <p className="font-medium text-foreground">{formData.address}</p>
                )}
              </div>
            </div>
          </div>

          {/* Academic Information */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-foreground">Academic Information</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground">Admission No</label>
                  <p className="font-medium text-foreground">{displayData.admissionNo}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Roll No</label>
                  <p className="font-medium text-foreground">{displayData.rollNo}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Class
                  </label>
                  <p className="font-medium text-foreground">
                    {displayData.class}-{displayData.section}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">House</label>
                  <span
                    className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium"
                    style={house ? { backgroundColor: `${house.colour}22`, color: house.colour } : undefined}
                  >
                    {displayData.house}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground">Academic Year</label>
                  <p className="font-medium text-foreground">{displayData.academicYear}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Admission Date</label>
                  <p className="font-medium text-foreground">
                    {displayData.admissionDate ? new Date(displayData.admissionDate).toLocaleDateString(intlLocale(), {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    }) : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Parent/Guardian Information */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-foreground">Parent/Guardian Information</h2>
            </div>
            <div className="p-5 space-y-4">
              {student.guardians && student.guardians.length > 0 ? (
                student.guardians.map((g, i) => (
                  <div key={`${g.name}-${i}`} className="p-4 rounded-lg bg-muted/50">
                    <h3 className="text-sm font-semibold text-foreground mb-3 capitalize">
                      {g.relation ? `${g.relation}'s Details` : 'Guardian Details'}
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Name</span>
                        <span className="text-sm font-medium text-foreground">{g.name || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Phone</span>
                        <span className="text-sm font-medium text-foreground">{g.phone || 'N/A'}</span>
                      </div>
                      {g.occupation ? (
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Occupation</span>
                          <span className="text-sm font-medium text-foreground">{g.occupation}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No parent or guardian is linked to your record yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
