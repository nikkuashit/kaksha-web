import type { Connect, Plugin } from 'vite'

/**
 * On the live site Apache serves the static landing page at "/" for the main
 * domain (see public/.htaccess). The Vite dev and preview servers have no
 * Apache, so "/" reached the app, which sends everyone to /auth. This gives
 * local runs the same behaviour. Set VITE_SPA_ROOT=1 to get the old behaviour
 * (open the app at "/").
 */
export function rewriteRootToLanding(url: string | undefined): string | undefined {
  if (!url) {
    return undefined
  }
  const [path, query] = url.split('?')
  if (path !== '/') {
    return undefined
  }
  return `/landing.html${query ? `?${query}` : ''}`
}

export function landingAtRoot(enabled: boolean = process.env.VITE_SPA_ROOT !== '1'): Plugin {
  const handler: Connect.NextHandleFunction = (req, _res, next) => {
    if (enabled) {
      const to = rewriteRootToLanding(req.url)
      if (to) {
        req.url = to
      }
    }
    next()
  }
  return {
    name: 'kaksha-landing-at-root',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
