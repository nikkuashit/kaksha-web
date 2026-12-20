import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { ThemeProvider } from 'next-themes'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { RouterErrorComponent, RouterNotFoundComponent } from '@/components/RouterFallbacks'
import { routeTree } from './routeTree.gen'
import { CustomThemeProvider } from './lib/theme/ThemeProvider'
import { AuthProvider } from './contexts/AuthContext'
import { getCurrentOrgSlug, initOrgSlug } from './lib/orgSlug'
import { applyCachedSchoolTheme } from './lib/schoolTheme'
import { SchoolThemeSync } from './components/branding/SchoolThemeSync'
import { installAuthInterceptors } from './lib/http'
import './index.css'
import { i18nReady } from './lib/i18n' // Initialize i18n
import { applySchoolLanguage, loadLocale } from './lib/locale'

// Multi-tenant: resolve which school this request belongs to and send it
// on every axios call via a default header (no shared axios instance
// exists in this codebase - every service file calls axios directly - so
// a global default is the least invasive way to cover all of them).
initOrgSlug()
// Paint in the school's theme colour straight away (cached for this school), before the branding request returns.
applyCachedSchoolTheme(getCurrentOrgSlug())
// Token + tenant headers, single 401 refresh/retry, forced password change.
installAuthInterceptors()

// Create a query client instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

// Create a new router instance
const router = createRouter({
  routeTree,
  defaultErrorComponent: RouterErrorComponent,
  defaultNotFoundComponent: RouterNotFoundComponent,
})

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// Wait for the first language (a small JSON for non-English) so the first paint is already translated.
await i18nReady
// The school's country, currency, time zone and default language (cached per school after the first visit).
await loadLocale()
await applySchoolLanguage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <SchoolThemeSync />
      <AuthProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          <CustomThemeProvider>
            <TooltipProvider>
              <RouterProvider router={router} />
              <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
            />
            </TooltipProvider>
          </CustomThemeProvider>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)