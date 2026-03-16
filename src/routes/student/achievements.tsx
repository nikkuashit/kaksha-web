/**
 * Student Achievements Page
 * View certificates, awards, and accomplishments
 */

import { createFileRoute } from '@tanstack/react-router'
import { StudentLayout } from '../../components/layouts/StudentLayout'
import {
  Award,
  Trophy,
  Medal,
  Star,
  Calendar,
  Download,
  ExternalLink,
} from 'lucide-react'

export const Route = createFileRoute('/student/achievements')({
  component: StudentAchievements,
})

interface Achievement {
  id: string
  title: string
  category: 'academic' | 'sports' | 'cultural' | 'other'
  type: 'certificate' | 'award' | 'medal' | 'recognition'
  description: string
  date: string
  issuer: string
  position?: string
  event?: string
  certificateUrl?: string
}

function StudentAchievements() {
  // Mock achievements data
  const achievements: Achievement[] = [
    {
      id: '1',
      title: '100% Attendance Award',
      category: 'academic',
      type: 'certificate',
      description: 'Awarded for maintaining 100% attendance throughout the academic year.',
      date: '2024-02-28',
      issuer: 'St. Vincent Pallotti School',
      certificateUrl: '#',
    },
    {
      id: '2',
      title: 'Math Olympiad - 2nd Place',
      category: 'academic',
      type: 'medal',
      description: 'Secured second position in the District Level Mathematics Olympiad.',
      date: '2024-01-15',
      issuer: 'Chhattisgarh State Education Board',
      position: '2nd',
      event: 'District Mathematics Olympiad 2024',
    },
    {
      id: '3',
      title: 'Science Fair Winner',
      category: 'academic',
      type: 'award',
      description: 'Won first prize for innovative project on renewable energy solutions.',
      date: '2023-12-10',
      issuer: 'St. Vincent Pallotti School',
      position: '1st',
      event: 'Annual Science Fair 2023',
      certificateUrl: '#',
    },
    {
      id: '4',
      title: 'Inter-School Cricket Champion',
      category: 'sports',
      type: 'medal',
      description: 'Team captain who led the school cricket team to victory in inter-school tournament.',
      date: '2023-11-25',
      issuer: 'Korba District Sports Association',
      position: 'Champion',
      event: 'Inter-School Cricket Tournament 2023',
    },
    {
      id: '5',
      title: 'Best Speaker Award',
      category: 'cultural',
      type: 'award',
      description: 'Recognized as the best speaker in the annual debate competition.',
      date: '2023-10-15',
      issuer: 'St. Vincent Pallotti School',
      event: 'Annual Debate Competition 2023',
      certificateUrl: '#',
    },
    {
      id: '6',
      title: 'Annual Day Dance Performance',
      category: 'cultural',
      type: 'certificate',
      description: 'Certificate of participation for group dance performance at Annual Day.',
      date: '2023-09-20',
      issuer: 'St. Vincent Pallotti School',
      event: 'Annual Day 2023',
    },
    {
      id: '7',
      title: 'Good Citizen Award',
      category: 'other',
      type: 'recognition',
      description: 'Recognized for exemplary behavior and helping fellow students.',
      date: '2023-08-15',
      issuer: 'St. Vincent Pallotti School',
    },
    {
      id: '8',
      title: 'Art Competition - 3rd Place',
      category: 'cultural',
      type: 'medal',
      description: 'Won third prize in the state-level painting competition.',
      date: '2023-07-10',
      issuer: 'Chhattisgarh Kala Academy',
      position: '3rd',
      event: 'State Level Art Competition 2023',
      certificateUrl: '#',
    },
  ]

  const stats = {
    total: achievements.length,
    academic: achievements.filter((a) => a.category === 'academic').length,
    sports: achievements.filter((a) => a.category === 'sports').length,
    cultural: achievements.filter((a) => a.category === 'cultural').length,
    other: achievements.filter((a) => a.category === 'other').length,
  }

  const getCategoryColor = (category: Achievement['category']) => {
    switch (category) {
      case 'academic':
        return 'bg-blue-100 text-blue-700'
      case 'sports':
        return 'bg-green-100 text-green-700'
      case 'cultural':
        return 'bg-purple-100 text-purple-700'
      case 'other':
        return 'bg-gray-100 text-gray-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getTypeIcon = (type: Achievement['type']) => {
    switch (type) {
      case 'certificate':
        return <Award className="w-5 h-5" />
      case 'award':
        return <Trophy className="w-5 h-5" />
      case 'medal':
        return <Medal className="w-5 h-5" />
      case 'recognition':
        return <Star className="w-5 h-5" />
      default:
        return <Award className="w-5 h-5" />
    }
  }

  const getPositionBadge = (position?: string) => {
    if (!position) {return null}
    const colors = {
      '1st': 'bg-yellow-400 text-yellow-900',
      '2nd': 'bg-gray-300 text-gray-800',
      '3rd': 'bg-amber-600 text-white',
      'Champion': 'bg-yellow-400 text-yellow-900',
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[position as keyof typeof colors] || 'bg-emerald-100 text-emerald-700'}`}>
        {position}
      </span>
    )
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  return (
    <StudentLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Achievements</h1>
          <p className="text-muted-foreground mt-1">View your certificates, awards, and accomplishments</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl p-5 text-white">
            <div className="flex items-center justify-between mb-2">
              <Trophy className="w-8 h-8 opacity-80" />
              <span className="text-3xl font-bold">{stats.total}</span>
            </div>
            <p className="text-amber-100 text-sm">Total Achievements</p>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Award className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{stats.academic}</p>
                <p className="text-xs text-muted-foreground">Academic</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Medal className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{stats.sports}</p>
                <p className="text-xs text-muted-foreground">Sports</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Star className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{stats.cultural}</p>
                <p className="text-xs text-muted-foreground">Cultural</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Trophy className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{stats.other}</p>
                <p className="text-xs text-muted-foreground">Other</p>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((achievement) => (
            <div
              key={achievement.id}
              className="bg-white rounded-lg border border-border p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className={`p-3 rounded-xl ${getCategoryColor(achievement.category)}`}>
                  {getTypeIcon(achievement.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-foreground">{achievement.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(achievement.category)}`}>
                          {achievement.category.charAt(0).toUpperCase() + achievement.category.slice(1)}
                        </span>
                        {getPositionBadge(achievement.position)}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground mt-2">{achievement.description}</p>

                  {achievement.event && (
                    <p className="text-sm text-foreground mt-2">
                      <span className="text-muted-foreground">Event:</span> {achievement.event}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(achievement.date)}
                      </div>
                      <span>•</span>
                      <span>{achievement.issuer}</span>
                    </div>

                    {achievement.certificateUrl && (
                      <div className="flex items-center gap-2">
                        <button className="flex items-center gap-1 px-3 py-1 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        <button className="flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                          <ExternalLink className="w-4 h-4" />
                          View
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {achievements.length === 0 && (
          <div className="bg-white rounded-lg border border-border p-10 text-center">
            <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground">No achievements yet</h3>
            <p className="text-muted-foreground mt-1">
              Your achievements will appear here as you earn them.
            </p>
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
