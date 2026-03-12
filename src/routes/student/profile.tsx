/**
 * Student Profile Page
 * View and update personal profile information
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import { useAuth } from '../../contexts/AuthContext'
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
} from 'lucide-react'

export const Route = createFileRoute('/student/profile')({
  component: StudentProfile,
})

function StudentProfile() {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)

  // Mock student profile data
  const studentProfile = {
    // Personal Info
    firstName: user?.first_name || 'Rahul',
    lastName: user?.last_name || 'Kumar',
    email: user?.email || 'rahul.kumar@student.svpkorba.edu',
    phone: '+91 98765 43210',
    dateOfBirth: '2008-05-15',
    gender: 'Male',
    bloodGroup: 'O+',
    address: '123, Main Street, Korba, Chhattisgarh - 495677',

    // Academic Info
    admissionNo: 'SVP2024001',
    rollNo: '001',
    class: '10',
    section: 'A',
    house: 'Red House',
    academicYear: '2023-24',
    admissionDate: '2020-04-01',

    // Parent/Guardian Info
    fatherName: 'Mr. Rajesh Kumar',
    fatherPhone: '+91 98765 43211',
    fatherOccupation: 'Business',
    motherName: 'Mrs. Sunita Kumar',
    motherPhone: '+91 98765 43212',
    motherOccupation: 'Homemaker',

    // Emergency Contact
    emergencyContact: 'Mr. Rajesh Kumar',
    emergencyPhone: '+91 98765 43211',
    emergencyRelation: 'Father',
  }

  const [formData, setFormData] = useState({
    phone: studentProfile.phone,
    address: studentProfile.address,
  })

  const handleSave = () => {
    // TODO: API call to update profile
    setIsEditing(false)
  }

  const handleCancel = () => {
    setFormData({
      phone: studentProfile.phone,
      address: studentProfile.address,
    })
    setIsEditing(false)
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
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
              >
                <Save className="w-4 h-4" />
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
                    alt={`${studentProfile.firstName} ${studentProfile.lastName}`}
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold">
                    {studentProfile.firstName[0]}{studentProfile.lastName[0]}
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
                {studentProfile.firstName} {studentProfile.lastName}
              </h2>
              <p className="text-emerald-100 mt-1">
                Class {studentProfile.class}-{studentProfile.section} | Roll No: {studentProfile.rollNo}
              </p>
              <p className="text-emerald-100 text-sm mt-1">
                Admission No: {studentProfile.admissionNo}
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
                  <p className="font-medium text-foreground">{studentProfile.firstName}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Last Name</label>
                  <p className="font-medium text-foreground">{studentProfile.lastName}</p>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Email
                </label>
                <p className="font-medium text-foreground">{studentProfile.email}</p>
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
                  <p className="font-medium text-foreground">{studentProfile.phone}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Date of Birth
                  </label>
                  <p className="font-medium text-foreground">
                    {new Date(studentProfile.dateOfBirth).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Gender</label>
                  <p className="font-medium text-foreground">{studentProfile.gender}</p>
                </div>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Blood Group</label>
                <span className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                  {studentProfile.bloodGroup}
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
                  <p className="font-medium text-foreground">{studentProfile.address}</p>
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
                  <p className="font-medium text-foreground">{studentProfile.admissionNo}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Roll No</label>
                  <p className="font-medium text-foreground">{studentProfile.rollNo}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Class
                  </label>
                  <p className="font-medium text-foreground">
                    {studentProfile.class}-{studentProfile.section}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">House</label>
                  <span className="inline-block px-2 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                    {studentProfile.house}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground">Academic Year</label>
                  <p className="font-medium text-foreground">{studentProfile.academicYear}</p>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Admission Date</label>
                  <p className="font-medium text-foreground">
                    {new Date(studentProfile.admissionDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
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
              {/* Father's Details */}
              <div className="p-4 rounded-lg bg-muted/50">
                <h3 className="text-sm font-semibold text-foreground mb-3">Father's Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Name</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.fatherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Phone</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.fatherPhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Occupation</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.fatherOccupation}</span>
                  </div>
                </div>
              </div>

              {/* Mother's Details */}
              <div className="p-4 rounded-lg bg-muted/50">
                <h3 className="text-sm font-semibold text-foreground mb-3">Mother's Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Name</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.motherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Phone</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.motherPhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Occupation</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.motherOccupation}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border flex items-center gap-2">
              <Phone className="w-5 h-5 text-red-600" />
              <h2 className="text-lg font-semibold text-foreground">Emergency Contact</h2>
            </div>
            <div className="p-5">
              <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Contact Name</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.emergencyContact}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Phone</span>
                    <span className="text-sm font-medium text-red-600">{studentProfile.emergencyPhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Relation</span>
                    <span className="text-sm font-medium text-foreground">{studentProfile.emergencyRelation}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
