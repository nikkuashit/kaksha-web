/**
 * AdminLayout Component
 * Layout wrapper for admin pages with sidebar, header, and protected route
 */

import { ReactNode, useState, useEffect } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_DISPLAY_NAMES } from '../../config/permissions'
import {
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  GraduationCap,
  Bell,
  LogOut,
  ChevronDown,
  ChevronRight,
  Home,
  Layers,
  SlidersHorizontal,
  Newspaper,
  MessageSquareText,
  CalendarDays,
  LayoutTemplate,
  User,
  FileText,
  Building2,
  Briefcase,
  UserCog,
  CalendarCheck,
  ClipboardList,
  UserPlus,
  ListTodo,
  Cog,
  Bus,
  MapPin,
  Route,
  CircleDot,
  UserCheck,
  ClipboardCheck,
  BookOpen,
  DollarSign,
  Grid3X3,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react'
import { NotificationBell } from '../notifications'

interface AdminLayoutProps {
  children: ReactNode
}

interface MenuItem {
  id: string
  label: string
  icon: LucideIcon
  href: string
}

interface NavGroup {
  id: string
  label: string
  icon: LucideIcon
  items: MenuItem[]
}

type NavItem = MenuItem | NavGroup

function isNavGroup(item: NavItem): item is NavGroup {
  return 'items' in item
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())
  const location = useLocation()
  const { user, logout } = useAuth()

  // Navigation structure with groups
  const navigation: NavItem[] = [
    // Dashboard - standalone
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
    // Tasks group
    {
      id: 'tasks',
      label: 'Tasks',
      icon: ListTodo,
      items: [
        { id: 'requests', label: 'Requests', icon: FileText, href: '/admin/requests' },
        { id: 'notifications', label: 'Notifications', icon: Bell, href: '/admin/notifications' },
      ],
    },
    // Content group
    {
      id: 'content-group',
      label: 'Content',
      icon: Layers,
      items: [
        { id: 'content', label: 'Pages', icon: Layers, href: '/admin/content' },
        { id: 'landing', label: 'Landing Page', icon: LayoutTemplate, href: '/admin/landing' },
        { id: 'sliders', label: 'Sliders', icon: SlidersHorizontal, href: '/admin/sliders' },
        { id: 'news', label: 'News', icon: Newspaper, href: '/admin/news' },
        { id: 'events', label: 'Events', icon: CalendarDays, href: '/admin/events' },
        { id: 'marquees', label: 'Marquees', icon: MessageSquareText, href: '/admin/marquees' },
      ],
    },
    // Academics group
    {
      id: 'academics',
      label: 'Academics',
      icon: GraduationCap,
      items: [
        { id: 'grade-types', label: 'Grade Types', icon: Grid3X3, href: '/admin/grade-types' },
        { id: 'grades', label: 'Grades', icon: Grid3X3, href: '/admin/grades' },
        { id: 'sections', label: 'Sections', icon: Layers, href: '/admin/sections' },
        { id: 'room-layouts', label: 'Room Layouts', icon: LayoutGrid, href: '/admin/room-layouts' },
        { id: 'students', label: 'Students', icon: GraduationCap, href: '/admin/students' },
        { id: 'admissions', label: 'Admissions', icon: UserPlus, href: '/admin/admissions' },
        { id: 'attendance', label: 'Attendance', icon: ClipboardCheck, href: '/admin/attendance' },
        { id: 'exams', label: 'Exams', icon: BookOpen, href: '/admin/exams' },
        { id: 'fees', label: 'Fees', icon: DollarSign, href: '/admin/fees' },
      ],
    },
    // People group
    {
      id: 'people',
      label: 'People',
      icon: Users,
      items: [
        { id: 'users', label: 'Users', icon: Users, href: '/admin/users' },
        { id: 'employees', label: 'Employees', icon: UserCog, href: '/admin/employees' },
        { id: 'departments', label: 'Departments', icon: Building2, href: '/admin/departments' },
        { id: 'designations', label: 'Designations', icon: Briefcase, href: '/admin/designations' },
      ],
    },
    // Leave group
    {
      id: 'leave',
      label: 'Leave',
      icon: CalendarCheck,
      items: [
        { id: 'leave-policies', label: 'Leave Policies', icon: ClipboardList, href: '/admin/leave-policies' },
        { id: 'leave-approvals', label: 'Leave Approvals', icon: CalendarCheck, href: '/admin/leave-approvals' },
      ],
    },
    // Transport group
    {
      id: 'transport',
      label: 'Transport',
      icon: Bus,
      items: [
        { id: 'geofence', label: 'Geofence', icon: MapPin, href: '/admin/geofence' },
        { id: 'vehicles', label: 'Vehicles', icon: Bus, href: '/admin/vehicles' },
        { id: 'drivers', label: 'Drivers', icon: UserCheck, href: '/admin/drivers' },
        { id: 'bus-stops', label: 'Bus Stops', icon: CircleDot, href: '/admin/bus-stops' },
        { id: 'routes', label: 'Routes', icon: Route, href: '/admin/transport-routes' },
      ],
    },
    // System group
    {
      id: 'system',
      label: 'System',
      icon: Cog,
      items: [
        { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/settings' },
      ],
    },
  ]

  const isActive = (href: string) => {
    if (href === '/admin') {
      return location.pathname === '/admin' || location.pathname === '/admin/'
    }
    return location.pathname.startsWith(href)
  }

  const isGroupActive = (group: NavGroup) => {
    return group.items.some((item) => isActive(item.href))
  }

  // Auto-expand groups that have active items
  useEffect(() => {
    const activeGroups = new Set<string>()
    navigation.forEach((item) => {
      if (isNavGroup(item) && isGroupActive(item)) {
        activeGroups.add(item.id)
      }
    })
    setExpandedGroups(activeGroups)
  }, [location.pathname])

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }

  const handleLogout = async () => {
    await logout()
    window.location.href = '/auth'
  }

  // Get user display info
  const userName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : 'Loading...'
  const userEmail = user?.email || ''
  const userRole = user?.role
    ? ROLE_DISPLAY_NAMES[user.role]
    : 'Admin'
  const userInitials = user
    ? `${user.first_name?.[0] || ''}${user.last_name?.[0] || user.username[0]}`
    : 'A'

  return (
    <ProtectedRoute requiredRoles={['super_admin', 'school_admin']}>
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
            {navigation.map((item) => {
              if (isNavGroup(item)) {
                const Icon = item.icon
                const isExpanded = expandedGroups.has(item.id)
                const groupActive = isGroupActive(item)

                return (
                  <div key={item.id}>
                    {/* Group Header */}
                    <button
                      onClick={() => toggleGroup(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                        groupActive
                          ? 'text-primary font-semibold'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                      title={!isSidebarOpen ? item.label : undefined}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      {isSidebarOpen && (
                        <>
                          <span className="flex-1 text-left text-sm font-medium">
                            {item.label}
                          </span>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </>
                      )}
                    </button>

                    {/* Group Items */}
                    {isSidebarOpen && isExpanded && (
                      <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-border pl-3">
                        {item.items.map((subItem) => {
                          const SubIcon = subItem.icon
                          const subActive = isActive(subItem.href)
                          return (
                            <Link
                              key={subItem.id}
                              to={subItem.href}
                              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm ${
                                subActive
                                  ? 'bg-primary text-white'
                                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                              }`}
                            >
                              <SubIcon className="w-4 h-4 flex-shrink-0" />
                              <span>{subItem.label}</span>
                            </Link>
                          )
                        })}
                      </div>
                    )}

                    {/* Collapsed sidebar - show tooltip on hover */}
                    {!isSidebarOpen && (
                      <div className="ml-0 mt-1 space-y-0.5">
                        {item.items.map((subItem) => {
                          const SubIcon = subItem.icon
                          const subActive = isActive(subItem.href)
                          return (
                            <Link
                              key={subItem.id}
                              to={subItem.href}
                              className={`w-full flex items-center justify-center py-2 rounded-lg transition-colors ${
                                subActive
                                  ? 'bg-primary text-white'
                                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                              }`}
                              title={subItem.label}
                            >
                              <SubIcon className="w-4 h-4" />
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              }

              // Regular menu item (not a group)
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                    active
                      ? 'bg-primary text-white'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                  title={!isSidebarOpen ? item.label : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {isSidebarOpen && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* User Section */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={userName}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-medium text-primary">
                    {userInitials}
                  </span>
                )}
              </div>
              {isSidebarOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {userRole}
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
              <NotificationBell />

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-foreground">{userName}</p>
                    <p className="text-xs text-muted-foreground">{userEmail}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                {isUserMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setIsUserMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-border z-20 py-1">
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-medium text-foreground">{userName}</p>
                        <p className="text-xs text-muted-foreground">{userEmail}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded">
                          {userRole}
                        </span>
                      </div>
                      <div className="py-1">
                        <a
                          href="/admin/profile"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <User className="w-4 h-4" />
                          Profile
                        </a>
                        <a
                          href="/admin/settings"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors"
                        >
                          <Settings className="w-4 h-4" />
                          Settings
                        </a>
                      </div>
                      <div className="border-t border-border py-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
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
