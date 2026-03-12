/**
 * Parent Children Page
 * View all children and their details
 */

import { createFileRoute } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import {
  Users,
  GraduationCap,
  ClipboardCheck,
  FileSpreadsheet,
  Calendar,
  Mail,
  Phone,
  ChevronRight,
  TrendingUp,
  TrendingDown,
} from 'lucide-react'

export const Route = createFileRoute('/parent/children')({
  component: ParentChildren,
})

function ParentChildren() {
  // Mock data for children
  const children = [
    {
      id: 1,
      name: 'Aarav Sharma',
      class: 'Class 10-A',
      section: 'A',
      rollNo: '001',
      admissionNo: 'ADM2020001',
      dob: '2008-05-15',
      bloodGroup: 'O+',
      image: null,
      classTeacher: {
        name: 'Mrs. Priya Verma',
        email: 'priya.verma@school.edu',
        phone: '+91 98765 43210',
      },
      attendance: { present: 92, total: 100, percentage: 92 },
      grades: { average: 85, rank: 5, trend: 'up' as const },
      subjects: [
        { name: 'Mathematics', grade: 88, teacher: 'Mr. Rajan' },
        { name: 'Science', grade: 82, teacher: 'Mrs. Gupta' },
        { name: 'English', grade: 90, teacher: 'Ms. Sharma' },
        { name: 'Hindi', grade: 78, teacher: 'Mr. Tiwari' },
        { name: 'Social Studies', grade: 85, teacher: 'Mrs. Das' },
      ],
    },
    {
      id: 2,
      name: 'Ananya Sharma',
      class: 'Class 7-B',
      section: 'B',
      rollNo: '015',
      admissionNo: 'ADM2022015',
      dob: '2011-08-22',
      bloodGroup: 'A+',
      image: null,
      classTeacher: {
        name: 'Mr. Amit Kumar',
        email: 'amit.kumar@school.edu',
        phone: '+91 98765 43211',
      },
      attendance: { present: 88, total: 100, percentage: 88 },
      grades: { average: 91, rank: 2, trend: 'up' as const },
      subjects: [
        { name: 'Mathematics', grade: 95, teacher: 'Mr. Sharma' },
        { name: 'Science', grade: 89, teacher: 'Mrs. Patel' },
        { name: 'English', grade: 92, teacher: 'Ms. Roy' },
        { name: 'Hindi', grade: 88, teacher: 'Mr. Singh' },
        { name: 'Social Studies', grade: 91, teacher: 'Mrs. Reddy' },
      ],
    },
  ]

  return (
    <ParentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Children</h1>
          <p className="text-muted-foreground mt-1">
            View detailed information about your children
          </p>
        </div>

        {/* Children Cards */}
        <div className="space-y-6">
          {children.map((child) => (
            <div
              key={child.id}
              className="bg-white rounded-xl border border-border overflow-hidden"
            >
              {/* Child Header */}
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                    {child.image ? (
                      <img
                        src={child.image}
                        alt={child.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl font-bold">
                        {child.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold">{child.name}</h2>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-blue-100 text-sm">
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-4 h-4" />
                        {child.class}
                      </span>
                      <span>Roll No: {child.rollNo}</span>
                      <span>Adm No: {child.admissionNo}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={`/parent/attendance?child=${child.id}`}
                      className="px-4 py-2 bg-white/20 rounded-lg text-sm font-medium hover:bg-white/30 transition-colors"
                    >
                      Attendance
                    </a>
                    <a
                      href={`/parent/grades?child=${child.id}`}
                      className="px-4 py-2 bg-white/20 rounded-lg text-sm font-medium hover:bg-white/30 transition-colors"
                    >
                      Grades
                    </a>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Stats */}
                  <div className="lg:col-span-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                      <div className="bg-muted/50 rounded-lg p-4 text-center">
                        <ClipboardCheck className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                        <p className="text-2xl font-bold text-foreground">{child.attendance.percentage}%</p>
                        <p className="text-xs text-muted-foreground">Attendance</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 text-center">
                        <FileSpreadsheet className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                        <p className="text-2xl font-bold text-foreground">{child.grades.average}%</p>
                        <p className="text-xs text-muted-foreground">Average Grade</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 text-center">
                        <Users className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                        <p className="text-2xl font-bold text-foreground">#{child.grades.rank}</p>
                        <p className="text-xs text-muted-foreground">Class Rank</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 text-center">
                        {child.grades.trend === 'up' ? (
                          <TrendingUp className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                        ) : (
                          <TrendingDown className="w-6 h-6 text-red-600 mx-auto mb-2" />
                        )}
                        <p className="text-2xl font-bold text-foreground capitalize">{child.grades.trend}</p>
                        <p className="text-xs text-muted-foreground">Performance</p>
                      </div>
                    </div>

                    {/* Subjects */}
                    <h3 className="text-sm font-medium text-muted-foreground mb-3">Subject Performance</h3>
                    <div className="space-y-3">
                      {child.subjects.map((subject, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <div className="w-28 text-sm font-medium text-foreground">{subject.name}</div>
                          <div className="flex-1">
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  subject.grade >= 90 ? 'bg-emerald-500' :
                                  subject.grade >= 75 ? 'bg-blue-500' :
                                  subject.grade >= 60 ? 'bg-amber-500' :
                                  'bg-red-500'
                                }`}
                                style={{ width: `${subject.grade}%` }}
                              />
                            </div>
                          </div>
                          <div className="w-12 text-right text-sm font-medium text-foreground">
                            {subject.grade}%
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Class Teacher */}
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-3">Class Teacher</h3>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">
                            {child.classTeacher.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{child.classTeacher.name}</p>
                          <p className="text-xs text-muted-foreground">Class Teacher</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <a
                          href={`mailto:${child.classTeacher.email}`}
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 transition-colors"
                        >
                          <Mail className="w-4 h-4" />
                          {child.classTeacher.email}
                        </a>
                        <a
                          href={`tel:${child.classTeacher.phone}`}
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 transition-colors"
                        >
                          <Phone className="w-4 h-4" />
                          {child.classTeacher.phone}
                        </a>
                      </div>
                    </div>

                    {/* Personal Details */}
                    <h3 className="text-sm font-medium text-muted-foreground mt-6 mb-3">Personal Details</h3>
                    <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Date of Birth</span>
                        <span className="font-medium text-foreground">
                          {new Date(child.dob).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Blood Group</span>
                        <span className="font-medium text-foreground">{child.bloodGroup}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Section</span>
                        <span className="font-medium text-foreground">{child.section}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ParentLayout>
  )
}
