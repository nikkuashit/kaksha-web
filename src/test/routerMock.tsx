import type { AnchorHTMLAttributes, ReactNode } from 'react'

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  to: string
  params?: Record<string, string>
  search?: Record<string, string | undefined>
  children?: ReactNode
}

/** The page the stubbed router is "on"; a test sets `routerState.pathname` to sit on another page. */
export const routerState = { pathname: '/platform' }

/** Stand-in for the router in component tests: a Link that renders a plain anchor with the route params filled in. */
export const routerMock = {
  Link: ({ to, params, search, children, ...rest }: LinkProps) => {
    const base = Object.entries(params ?? {}).reduce((path, [k, v]) => path.replace(`$${k}`, v), to)
    const query = Object.entries(search ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${v}`).join('&')
    return <a href={query ? `${base}?${query}` : base} {...rest}>{children}</a>
  },
  useLocation: () => ({ pathname: routerState.pathname, searchStr: '' }),
}
