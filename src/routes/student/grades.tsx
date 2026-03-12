/**
 * Student Grades Page
 * View personal grades and academic performance
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Award,
  BookOpen,
  ChevronDown,
} from 'lucide-react'

export const Route = createFileRoute('/student/grades')({
  component: StudentGrades,
})

function StudentGrades() {
  const [selectedTerm, setSelectedTerm] = useState('term2')

  // Mock grades data
  const overallStats = {
    cgpa: 8.5,
    rank: 5,
    totalStudents: 45,
    percentage: 85,
    trend: 'up' as const,
  }

  const subjectGrades = [
    { subject: 'Mathematics', score: 88, grade: 'A', maxScore: 100, teacher: 'Mrs. Sharma' },
    { subject: 'Science', score: 92, grade: 'A+', maxScore: 100, teacher: 'Dr. Patel' },
    { subject: 'English', score: 78, grade: 'B+', maxScore: 100, teacher: 'Mr. Verma' },
    { subject: 'Hindi', score: 85, grade: 'A', maxScore: 100, teacher: 'Mrs. Gupta' },
    { subject: 'Social Studies', score: 82, grade: 'A', maxScore: 100, teacher: 'Mr. Singh' },
    { subject: 'Computer Science', score: 95, grade: 'A+', maxScore: 100, teacher: 'Ms. Rao' },
  ]

  const recentAssessments = [
    { subject: 'Mathematics', type: 'Unit Test 1', score: '22/25', date: 'March 10', grade: 'A' },
    { subject: 'Science', type: 'Lab Practical', score: '18/20', date: 'March 8', grade: 'A' },
    { subject: 'English', type: 'Essay Writing', score: '15/20', date: 'March 5', grade: 'B+' },
    { subject: 'Hindi', type: 'Quiz', score: '9/10', date: 'March 3', grade: 'A+' },
    { subject: 'Computer Science', type: 'Project', score: '48/50', date: 'March 1', grade: 'A+' },
  ]

  const termHistory = [
    { term: 'Term 1 (2023-24)', percentage: 82, rank: 7, cgpa: 8.2 },
    { term: 'Term 2 (2022-23)', percentage: 80, rank: 8, cgpa: 8.0 },
    { term: 'Term 1 (2022-23)', percentage: 78, rank: 10, cgpa: 7.8 },
  ]

  const getGradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-emerald-600 bg-emerald-100'
    if (grade.startsWith('B')) return 'text-blue-600 bg-blue-100'
    if (grade.startsWith('C')) return 'text-amber-600 bg-amber-100'
    return 'text-red-600 bg-red-100'
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Grades</h1>
            <p className="text-muted-foreground mt-1">View your academic performance and progress</p>
          </div>
          <div className="relative">
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="appearance-none bg-white border border-border rounded-lg px-4 py-2 pr-10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="term2">Term 2 (2023-24)</option>
              <option value="term1">Term 1 (2023-24)</option>
              <option value="annual2023">Annual (2022-23)</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              </div>
              {overallStats.trend === 'up' ? (
                <TrendingUp className="w-5 h-5 text-emerald-500" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-500" />
              )}
            </div>
            <p className="text-2xl font-bold text-foreground">{overallStats.percentage}%</p>
            <p className="text-sm text-muted-foreground">Overall Percentage</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Award className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{overallStats.cgpa}</p>
            <p className="text-sm text-muted-foreground">CGPA (out of 10)</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-amber-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-amber-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">#{overallStats.rank}</p>
            <p className="text-sm text-muted-foreground">Class Rank (of {overallStats.totalStudents})</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BookOpen className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{subjectGrades.length}</p>
            <p className="text-sm text-muted-foreground">Subjects</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Subject-wise Grades */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Subject-wise Performance</h2>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {subjectGrades.map((subject, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">{subject.subject}</p>
                        <p className="text-xs text-muted-foreground">{subject.teacher}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-foreground">
                          {subject.score}/{subject.maxScore}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getGradeColor(subject.grade)}`}>
                          {subject.grade}
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          subject.score >= 90 ? 'bg-emerald-500' :
                          subject.score >= 80 ? 'bg-blue-500' :
                          subject.score >= 70 ? 'bg-amber-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${(subject.score / subject.maxScore) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Term History */}
          <div className="bg-white rounded-lg border border-border">
            <div className="px-5 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Performance History</h2>
            </div>
            <div className="p-5">
              <div className="space-y-4">
                {termHistory.map((term, index) => (
                  <div key={index} className="p-4 rounded-lg bg-muted/50">
                    <p className="font-medium text-foreground mb-2">{term.term}</p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-lg font-bold text-foreground">{term.percentage}%</p>
                        <p className="text-xs text-muted-foreground">Percentage</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-foreground">{term.cgpa}</p>
                        <p className="text-xs text-muted-foreground">CGPA</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-foreground">#{term.rank}</p>
                        <p className="text-xs text-muted-foreground">Rank</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Assessments */}
        <div className="bg-white rounded-lg border border-border">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Recent Assessments</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Subject</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Assessment</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Score</th>
                  <th className="text-left px-5 py-3 text-sm font-medium text-muted-foreground">Grade</th>
                </tr>
              </thead>
              <tbody>
                {recentAssessments.map((assessment, index) => (
                  <tr key={index} className="border-b border-border last:border-0 hover:bg-muted/50">
                    <td className="px-5 py-4 font-medium text-foreground">{assessment.subject}</td>
                    <td className="px-5 py-4 text-muted-foreground">{assessment.type}</td>
                    <td className="px-5 py-4 text-muted-foreground">{assessment.date}</td>
                    <td className="px-5 py-4 font-medium text-foreground">{assessment.score}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getGradeColor(assessment.grade)}`}>
                        {assessment.grade}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudentLayout>
  )
}
