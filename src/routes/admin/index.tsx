import { createFileRoute } from '@tanstack/react-router'
import { ProtectedRoute } from '../../components/auth/ProtectedRoute'
import {
  LayoutDashboard,
  FileText,
  Image,
  Menu,
  File,
  Settings,
  Users,
  GraduationCap,
  Bell,
  LogOut,
  ChevronDown,
  Home,
  Plus,
  Edit,
  Trash2,
  Eye
} from 'lucide-react'
import { useState } from 'react'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  // TODO: Replace with actual user data from auth context
  const user = {
    name: 'Admin User',
    email: 'admin@school.com',
    role: 'admin',
    avatar: null
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin', isInternal: true },
    { id: 'pages', label: 'Pages', icon: FileText, href: '/admin/pages', isInternal: false },
    { id: 'navigation', label: 'Navigation', icon: Menu, href: '/admin/navigation', isInternal: true },
    { id: 'sections', label: 'Sections', icon: File, href: '/admin/sections', isInternal: false },
    { id: 'galleries', label: 'Galleries', icon: Image, href: '/admin/galleries', isInternal: false },
    { id: 'users', label: 'Users', icon: Users, href: '/admin/users', isInternal: false },
    { id: 'students', label: 'Students', icon: GraduationCap, href: '/admin/students', isInternal: false },
    { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings', isInternal: false },
  ]

  return (
    <ProtectedRoute requiredRole={['admin', 'super_admin', 'school_admin']}>
      <div className="min-h-screen bg-background flex">
        {/* Sidebar */}
        <aside
          className={`${
            isSidebarOpen ? 'w-64' : 'w-20'
          } bg-white border-r border-border transition-all duration-300 flex flex-col`}
        >
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-border">
            {isSidebarOpen ? (
              <h1 className="text-xl font-bold text-primary">School CMS</h1>
            ) : (
              <div className="w-8 h-8 bg-primary rounded-lg" />
            )}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              if (item.isInternal) {
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveSection(item.id)
                      if (item.href !== '/admin') {
                        window.location.href = item.href
                      }
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary text-white'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                    title={!isSidebarOpen ? item.label : undefined}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {isSidebarOpen && (
                      <span className="font-medium">{item.label}</span>
                    )}
                  </button>
                )
              }

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                  title={!isSidebarOpen ? item.label : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {isSidebarOpen && (
                    <span className="font-medium">{item.label}</span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* User Section */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5 text-primary" />
              </div>
              {isSidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.role}
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 bg-white border-b border-border flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <a
                href="/"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                <Home className="w-4 h-4" />
                <span>Back to Website</span>
              </a>
            </div>

            <div className="flex items-center gap-4">
              {/* Notifications */}
              <button className="relative p-2 hover:bg-muted rounded-lg transition-colors">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
              </button>

              {/* User Menu */}
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Logout */}
              <button
                onClick={() => {
                  localStorage.removeItem('token')
                  localStorage.removeItem('userRole')
                  window.location.href = '/auth'
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </header>

          {/* Content Area */}
          <main className="flex-1 overflow-y-auto p-6">
            {activeSection === 'dashboard' && <DashboardContent />}
            {activeSection === 'pages' && <PagesContent />}
            {activeSection === 'navigation' && <NavigationContent />}
            {activeSection === 'sections' && <SectionsContent />}
            {activeSection === 'galleries' && <GalleriesContent />}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}

// Dashboard Content Component
function DashboardContent() {
  const stats = [
    { label: 'Total Pages', value: '12', icon: FileText, color: 'bg-blue-500' },
    { label: 'Galleries', value: '8', icon: Image, color: 'bg-green-500' },
    { label: 'Menu Items', value: '15', icon: Menu, color: 'bg-purple-500' },
    { label: 'Documents', value: '24', icon: File, color: 'bg-orange-500' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard</h2>
        <p className="text-muted-foreground">Welcome back! Here's an overview of your content.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="bg-white rounded-lg border border-border p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          )
        })}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg border border-border p-6">
        <h3 className="text-xl font-bold text-foreground mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {[
            { action: 'Page "About Us" updated', time: '2 hours ago', user: 'Admin User' },
            { action: 'New gallery "Sports Day 2024" created', time: '5 hours ago', user: 'Admin User' },
            { action: 'Navigation menu updated', time: '1 day ago', user: 'Admin User' },
          ].map((activity, index) => (
            <div key={index} className="flex items-start gap-3 pb-4 border-b border-border last:border-b-0 last:pb-0">
              <div className="w-2 h-2 bg-primary rounded-full mt-2" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{activity.action}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {activity.time} • by {activity.user}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Pages Content Component
function PagesContent() {
  // TODO: Replace with actual API data
  const pages = [
    { id: 1, title: 'About Us', slug: 'about-us', status: 'published', updatedAt: '2024-01-15' },
    { id: 2, title: 'Contact', slug: 'contact', status: 'published', updatedAt: '2024-01-14' },
    { id: 3, title: 'Admissions', slug: 'admissions', status: 'draft', updatedAt: '2024-01-13' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Pages</h2>
          <p className="text-muted-foreground">Manage your website pages</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          <span>New Page</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-foreground">Title</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-foreground">Slug</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-foreground">Status</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-foreground">Updated</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((page) => (
              <tr key={page.id} className="border-t border-border hover:bg-muted/50 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-foreground">{page.title}</td>
                <td className="px-6 py-4 text-sm text-muted-foreground">{page.slug}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      page.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {page.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-muted-foreground">{page.updatedAt}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="View">
                      <Eye className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <button className="p-2 hover:bg-muted rounded-lg transition-colors" title="Edit">
                      <Edit className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <button className="p-2 hover:bg-destructive/10 rounded-lg transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Navigation Content Component
function NavigationContent() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Navigation</h2>
          <p className="text-muted-foreground">Manage your website navigation menus</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          <span>New Menu Item</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-border p-6">
        <p className="text-muted-foreground">Navigation menu management interface coming soon...</p>
      </div>
    </div>
  )
}

// Sections Content Component
function SectionsContent() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Sections</h2>
          <p className="text-muted-foreground">Manage page sections and content blocks</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          <span>New Section</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-border p-6">
        <p className="text-muted-foreground">Section management interface coming soon...</p>
      </div>
    </div>
  )
}

// Galleries Content Component
function GalleriesContent() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Galleries</h2>
          <p className="text-muted-foreground">Manage photo galleries and images</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />
          <span>New Gallery</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-border p-6">
        <p className="text-muted-foreground">Gallery management interface coming soon...</p>
      </div>
    </div>
  )
}
