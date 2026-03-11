import { ReactNode, useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ProtectedRoute } from '../auth/ProtectedRoute'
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
  Layers,
  SlidersHorizontal,
  Newspaper,
  MessageSquareText,
  CalendarDays,
  LayoutTemplate,
} from 'lucide-react'

interface AdminLayoutProps {
  children: ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const location = useLocation()

  // TODO: Replace with actual user data from auth context
  const user = {
    name: 'Admin User',
    email: 'admin@school.com',
    role: 'admin',
    avatar: null
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
    { id: 'content', label: 'Content', icon: Layers, href: '/admin/content' },
    { id: 'landing', label: 'Landing Page', icon: LayoutTemplate, href: '/admin/landing' },
    { id: 'sections', label: 'Sections', icon: File, href: '/admin/sections' },
    { id: 'sliders', label: 'Sliders', icon: SlidersHorizontal, href: '/admin/sliders' },
    { id: 'news', label: 'News', icon: Newspaper, href: '/admin/news' },
    { id: 'events', label: 'Events', icon: CalendarDays, href: '/admin/events' },
    { id: 'marquees', label: 'Marquees', icon: MessageSquareText, href: '/admin/marquees' },
    { id: 'galleries', label: 'Galleries', icon: Image, href: '/admin/galleries' },
    { id: 'users', label: 'Users', icon: Users, href: '/admin/users' },
    { id: 'students', label: 'Students', icon: GraduationCap, href: '/admin/students' },
    { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings' },
  ]

  const isActive = (href: string) => {
    if (href === '/admin') {
      return location.pathname === '/admin' || location.pathname === '/admin/'
    }
    return location.pathname.startsWith(href)
  }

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
              const active = isActive(item.href)
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors ${
                    active
                      ? 'bg-primary text-white'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                  title={!isSidebarOpen ? item.label : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {isSidebarOpen && (
                    <span className="font-medium">{item.label}</span>
                  )}
                </Link>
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
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
