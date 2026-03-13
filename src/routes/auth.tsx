import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { GraduationCap, BookOpen, Users, Award, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { authService } from '../services/api/authService'
import axios from 'axios'

// Zod Schema for Sign In
const signInSchema = z.object({
  identifier: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
})

type SignInFormData = z.infer<typeof signInSchema>

// Define search params type
type AuthSearchParams = {
  redirect?: string
}

export const Route = createFileRoute('/auth')({
  component: AuthPage,
  validateSearch: (search: Record<string, unknown>): AuthSearchParams => {
    return {
      redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
    }
  },
})

function AuthPage() {
  const { login, isAuthenticated, isLoading: authLoading, getDashboardPath } = useAuth()
  const navigate = useNavigate()
  const search = useSearch({ from: '/auth' }) as AuthSearchParams

  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Sign In Form
  const signInForm = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  })

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      const redirectTo = search.redirect || getDashboardPath()
      navigate({ to: redirectTo })
    }
  }, [isAuthenticated, authLoading, navigate, search.redirect, getDashboardPath])

  const handleSignIn = async (data: SignInFormData) => {
    setServerError(null)
    setIsSubmitting(true)

    try {
      await login({ email: data.identifier, password: data.password })

      // Check if user must change password on first login
      if (authService.mustChangePassword()) {
        navigate({ to: '/change-password' })
        return
      }

      const redirectTo = search.redirect || getDashboardPath()
      navigate({ to: redirectTo })
    } catch (error) {
      console.error('Sign in error:', error)
      if (axios.isAxiosError(error) && error.response) {
        const responseData = error.response.data
        if (responseData.non_field_errors) {
          setServerError(responseData.non_field_errors.join(', '))
        } else if (responseData.detail) {
          setServerError(responseData.detail)
        } else {
          setServerError('Invalid credentials. Please check your email/username and password.')
        }
      } else {
        setServerError('An error occurred. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Show loading while checking auth state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-primary mx-auto mb-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - 60% - Background with Description */}
      <div className="hidden lg:flex lg:w-[60%] bg-gradient-to-br from-primary via-primary/90 to-primary/80 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center px-16 py-12">
          <div className="max-w-xl">
            {/* Logo/Brand */}
            <div className="mb-8">
              <h1 className="text-5xl font-bold text-white mb-4">
                St. Vincent Pallotti School
              </h1>
              <p className="text-white/90 text-xl">
                Excellence in Education Since 2007
              </p>
            </div>

            {/* Description */}
            <div className="mb-12">
              <p className="text-white/95 text-lg leading-relaxed mb-6">
                Join our community of learners and educators dedicated to fostering holistic development
                and academic excellence. Access personalized learning resources, track progress, and stay
                connected with our vibrant school community.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">CBSE Affiliated</h3>
                  <p className="text-white/80">
                    Comprehensive curriculum aligned with national standards
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Modern Learning</h3>
                  <p className="text-white/80">
                    Smart classrooms and digital resources for enhanced learning
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Experienced Faculty</h3>
                  <p className="text-white/80">
                    Dedicated teachers committed to student success
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg mb-1">Holistic Development</h3>
                  <p className="text-white/80">
                    Focus on academics, sports, arts, and character building
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - 40% - Authentication Forms */}
      <div className="w-full lg:w-[40%] flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          {/* Back to Home Link */}
          <div className="mb-8">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </a>
          </div>

          {/* Form Title */}
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-foreground mb-2">
              Welcome Back
            </h2>
            <p className="text-muted-foreground">
              Enter your credentials to access your account
            </p>
          </div>

          {/* Server Error Message */}
          {serverError && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          {/* Sign In Form */}
          <form onSubmit={signInForm.handleSubmit(handleSignIn)} className="space-y-4">
              <div>
                <label htmlFor="identifier" className="block text-sm font-medium text-foreground mb-2">
                  Email or Username
                </label>
                <input
                  type="text"
                  id="identifier"
                  {...signInForm.register('identifier')}
                  className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    signInForm.formState.errors.identifier ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isSubmitting}
                  placeholder="john.doe@example.com or johndoe"
                  autoComplete="username"
                />
                {signInForm.formState.errors.identifier && (
                  <p className="mt-1 text-sm text-destructive">{signInForm.formState.errors.identifier.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signin-password" className="block text-sm font-medium text-foreground mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="signin-password"
                    {...signInForm.register('password')}
                    className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      signInForm.formState.errors.password ? 'border-destructive' : 'border-input'
                    }`}
                    disabled={isSubmitting}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {signInForm.formState.errors.password && (
                  <p className="mt-1 text-sm text-destructive">{signInForm.formState.errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-input text-primary focus:ring-2 focus:ring-primary/50"
                  />
                  <span className="text-sm text-muted-foreground">Remember me</span>
                </label>
                <a href="#" className="text-sm text-primary hover:underline">
                  Forgot password?
                </a>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
          </form>

          {/* Info Text */}
          <div className="mt-8 pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground text-center">
              Don't have an account? Contact your school administrator to get started.
            </p>
          </div>

          {/* Mobile Description */}
          <div className="lg:hidden mt-8 pt-8 border-t border-border">
            <p className="text-sm text-muted-foreground text-center">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
