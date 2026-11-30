/**
 * Legacy route: /parent/bus-tracking-enhanced
 * The enhanced tracker is now the main page at /parent/bus-tracking.
 * Kept so old links and bookmarks keep working (query string such as ?student_id= is preserved).
 */

import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/parent/bus-tracking-enhanced')({
  beforeLoad: () => {
    throw redirect({ href: `/parent/bus-tracking${window.location.search}` })
  },
})
