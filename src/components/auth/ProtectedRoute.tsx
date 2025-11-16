import { Navigate } from '@tanstack/react-router'
import { ReactNode } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
  requiredRole?: string[]
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  // TODO: Replace with actual auth context
  const isAuthenticated = localStorage.getItem('token') !== null
  const userRole = localStorage.getItem('userRole') || ''

  if (!isAuthenticated) {
    return <Navigate to="/auth" />
  }

  if (requiredRole && requiredRole.length > 0 && !requiredRole.includes(userRole)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-destructive mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have permission to access this page.
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Go to Home
          </a>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
