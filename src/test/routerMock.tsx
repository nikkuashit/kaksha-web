import type { AnchorHTMLAttributes, ReactNode } from 'react'

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; params?: Record<string, string>; children?: ReactNode }

/** Stand-in for the router in component tests: a Link that renders a plain anchor with the route params filled in. */
export const routerMock = {
  Link: ({ to, params, children, ...rest }: LinkProps) => {
    const href = Object.entries(params ?? {}).reduce((path, [k, v]) => path.replace(`$${k}`, v), to)
    return <a href={href} {...rest}>{children}</a>
  },
  useLocation: () => ({ pathname: '/platform' }),
}
