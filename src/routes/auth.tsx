import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { GraduationCap, BookOpen, Users, Award, Eye, EyeOff } from 'lucide-react'
import { authService } from '../services/api/authService'
import axios from 'axios'

export const Route = createFileRoute('/auth')({
  component: AuthPage,
})

function AuthPage() {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin')
  const [loginMode, setLoginMode] = useState<'email' | 'username'>('email')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: ''
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setIsLoading(true)

    try {
      // Validation
      const newErrors: Record<string, string> = {}

      // Sign In validation
      if (activeTab === 'signin') {
        if (loginMode === 'email') {
          if (!formData.email) {
            newErrors['email'] = 'Email is required'
          } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors['email'] = 'Email is invalid'
          }
        } else {
          if (!formData.username) {
            newErrors['username'] = 'Username is required'
          } else if (formData.username.length < 3) {
            newErrors['username'] = 'Username must be at least 3 characters'
          }
        }
      }

      // Sign Up validation (always requires email)
      if (activeTab === 'signup') {
        if (!formData.email) {
          newErrors['email'] = 'Email is required'
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
          newErrors['email'] = 'Email is invalid'
        }

        if (!formData.username) {
          newErrors['username'] = 'Username is required'
        } else if (formData.username.length < 3) {
          newErrors['username'] = 'Username must be at least 3 characters'
        } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
          newErrors['username'] = 'Username can only contain letters, numbers, and underscores'
        }

        if (!formData.firstName) newErrors['firstName'] = 'First name is required'
        if (!formData.lastName) newErrors['lastName'] = 'Last name is required'

        if (formData.password !== formData.confirmPassword) {
          newErrors['confirmPassword'] = 'Passwords do not match'
        }
      }

      // Password validation (for both signin and signup)
      if (!formData.password) {
        newErrors['password'] = 'Password is required'
      } else if (formData.password.length < 8) {
        newErrors['password'] = 'Password must be at least 8 characters'
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        setIsLoading(false)
        return
      }

      // Call the actual API
      if (activeTab === 'signin') {
        // For signin, use either email or username based on loginMode
        const identifier = loginMode === 'email' ? formData.email : formData.username
        await authService.login(identifier, formData.password)
      } else {
        // For signup, register with email
        await authService.register(
          formData.email,
          formData.password,
          formData.confirmPassword,
          formData.firstName,
          formData.lastName
        )
      }

      // Success - redirect to admin dashboard
      window.location.href = '/admin'

    } catch (error) {
      console.error('Auth error:', error)

      if (axios.isAxiosError(error) && error.response) {
        const data = error.response.data
        const newErrors: Record<string, string> = {}

        // Handle different error formats from dj-rest-auth
        if (data.non_field_errors) {
          newErrors['general'] = data.non_field_errors.join(', ')
        } else if (data.detail) {
          newErrors['general'] = data.detail
        } else if (data.email) {
          newErrors['email'] = Array.isArray(data.email) ? data.email[0] : data.email
        } else if (data.username) {
          newErrors['username'] = Array.isArray(data.username) ? data.username[0] : data.username
        } else if (data.password) {
          newErrors['password'] = Array.isArray(data.password) ? data.password[0] : data.password
        } else if (data.password1) {
          newErrors['password'] = Array.isArray(data.password1) ? data.password1[0] : data.password1
        } else {
          newErrors['general'] = 'An error occurred. Please check your credentials.'
        }

        setErrors(newErrors)
      } else {
        setErrors({ general: 'An error occurred. Please try again.' })
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    // Clear error for this field
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      })
    }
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

          {/* Tabs */}
          <div className="mb-8">
            <div className="flex rounded-lg bg-muted p-1">
              <button
                onClick={() => setActiveTab('signin')}
                className={`flex-1 py-3 px-4 rounded-md font-semibold transition-all duration-200 ${
                  activeTab === 'signin'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setActiveTab('signup')}
                className={`flex-1 py-3 px-4 rounded-md font-semibold transition-all duration-200 ${
                  activeTab === 'signup'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {/* Form Title */}
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-foreground mb-2">
              {activeTab === 'signin' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-muted-foreground">
              {activeTab === 'signin'
                ? 'Enter your credentials to access your account'
                : 'Fill in your details to get started'}
            </p>
          </div>

          {/* Error Message */}
          {errors['general'] && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{errors['general']}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === 'signup' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-foreground mb-2">
                    First Name
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors['firstName'] ? 'border-destructive' : 'border-input'
                    }`}
                    disabled={isLoading}
                    placeholder="John"
                  />
                  {errors['firstName'] && (
                    <p className="mt-1 text-sm text-destructive">{errors['firstName']}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-foreground mb-2">
                    Last Name
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors['lastName'] ? 'border-destructive' : 'border-input'
                    }`}
                    disabled={isLoading}
                    placeholder="Doe"
                  />
                  {errors['lastName'] && (
                    <p className="mt-1 text-sm text-destructive">{errors['lastName']}</p>
                  )}
                </div>
              </div>
            )}

            {/* Username field for signup, or conditional for signin */}
            {activeTab === 'signup' ? (
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-foreground mb-2">
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    errors['username'] ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isLoading}
                  placeholder="johndoe"
                />
                {errors['username'] && (
                  <p className="mt-1 text-sm text-destructive">{errors['username']}</p>
                )}
              </div>
            ) : (
              /* Sign In - Show either email or username based on toggle */
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor={loginMode === 'email' ? 'email' : 'username'} className="block text-sm font-medium text-foreground">
                    {loginMode === 'email' ? 'Email Address' : 'Username'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setLoginMode(loginMode === 'email' ? 'username' : 'email')}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Use {loginMode === 'email' ? 'Username' : 'Email'} instead
                  </button>
                </div>
                {loginMode === 'email' ? (
                  <>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                        errors['email'] ? 'border-destructive' : 'border-input'
                      }`}
                      disabled={isLoading}
                      placeholder="john.doe@example.com"
                    />
                    {errors['email'] && (
                      <p className="mt-1 text-sm text-destructive">{errors['email']}</p>
                    )}
                  </>
                ) : (
                  <>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                        errors['username'] ? 'border-destructive' : 'border-input'
                      }`}
                      disabled={isLoading}
                      placeholder="johndoe"
                    />
                    {errors['username'] && (
                      <p className="mt-1 text-sm text-destructive">{errors['username']}</p>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Email field for signup only (separate from conditional above) */}
            {activeTab === 'signup' && (
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    errors['email'] ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isLoading}
                  placeholder="john.doe@example.com"
                />
                {errors['email'] && (
                  <p className="mt-1 text-sm text-destructive">{errors['email']}</p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                    errors['password'] ? 'border-destructive' : 'border-input'
                  }`}
                  disabled={isLoading}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {errors['password'] && (
                <p className="mt-1 text-sm text-destructive">{errors['password']}</p>
              )}
            </div>

            {activeTab === 'signup' && (
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 pr-12 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all ${
                      errors['confirmPassword'] ? 'border-destructive' : 'border-input'
                    }`}
                    disabled={isLoading}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {errors['confirmPassword'] && (
                  <p className="mt-1 text-sm text-destructive">{errors['confirmPassword']}</p>
                )}
              </div>
            )}

            {activeTab === 'signin' && (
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
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </span>
              ) : (
                activeTab === 'signin' ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>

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
