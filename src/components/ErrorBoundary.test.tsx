import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { ErrorBoundary } from './ErrorBoundary'
import { RouterErrorComponent, RouterNotFoundComponent } from './RouterFallbacks'

let shouldThrow = true
function Bomb() {
  if (shouldThrow) {
    throw new Error('kaboom')
  }
  return <div>all good</div>
}

beforeEach(() => {
  shouldThrow = true
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => vi.restoreAllMocks())

describe('ErrorBoundary', () => {
  it('shows a friendly message for a throwing child and recovers on retry', async () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeTruthy()
    // dev mode shows details
    expect(screen.getByText(/kaboom/)).toBeTruthy()

    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('all good')).toBeTruthy()
  })

  it('renders children when nothing throws', () => {
    shouldThrow = false
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByText('all good')).toBeTruthy()
  })
})

describe('router fallbacks', () => {
  function makeRouter(path: string) {
    const root = createRootRoute({ component: () => (<><div>banner</div><Outlet /></>) })
    const broken = createRoute({ getParentRoute: () => root, path: '/broken', component: Bomb })
    const index = createRoute({ getParentRoute: () => root, path: '/', component: () => <div>home</div> })
    return createRouter({
      routeTree: root.addChildren([index, broken]),
      history: createMemoryHistory({ initialEntries: [path] }),
      defaultErrorComponent: RouterErrorComponent,
      defaultNotFoundComponent: RouterNotFoundComponent,
    })
  }

  it('renders the error component inside the layout and retries', async () => {
    render(<RouterProvider router={makeRouter('/broken')} />)
    expect((await screen.findByRole('alert')).textContent).toContain('Something went wrong')
    expect(screen.getByText('banner')).toBeTruthy()

    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('all good')).toBeTruthy()
  })

  it('renders the not-found component', async () => {
    render(<RouterProvider router={makeRouter('/nope')} />)
    expect(await screen.findByText('Page not found')).toBeTruthy()
    expect(screen.getByText('banner')).toBeTruthy()
  })
})
