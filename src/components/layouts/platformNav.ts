/**
 * The company console menu: ONE list. Each entry shows only for people whose role has its capability, so each team
 * sees its own tools. A new console screen = one line here + its route file.
 */
export interface PlatformNavItem {
  id: string
  to: string
  /** Capability that unlocks the entry ('*' roles pass everything); undefined = everybody. */
  capability?: string
  group: 'overview' | 'customers' | 'sales' | 'accounts' | 'company' | 'me'
}

export const PLATFORM_NAV: PlatformNavItem[] = [
  { id: 'home', to: '/platform', group: 'overview' },
  { id: 'business', to: '/platform/business', capability: 'dashboards.read', group: 'overview' },
  { id: 'schools', to: '/platform/schools', capability: 'schools.read_basic', group: 'customers' },
  { id: 'tickets', to: '/platform/tickets', capability: 'tickets.read', group: 'customers' },
  { id: 'leads', to: '/platform/leads', capability: 'leads.read', group: 'sales' },
  { id: 'trials', to: '/platform/trials', capability: 'demos.read', group: 'sales' },
  { id: 'funnel', to: '/platform/funnel', capability: 'funnel.read', group: 'sales' },
  { id: 'campaigns', to: '/platform/campaigns', capability: 'campaigns.read', group: 'sales' },
  { id: 'subscriptions', to: '/platform/subscriptions', capability: 'subscriptions.read', group: 'accounts' },
  { id: 'invoices', to: '/platform/invoices', capability: 'invoices.read', group: 'accounts' },
  { id: 'revenue', to: '/platform/revenue', capability: 'reports.finance', group: 'accounts' },
  { id: 'usage', to: '/platform/usage', capability: 'usage.read', group: 'accounts' },
  { id: 'articles', to: '/platform/articles', capability: 'kb.write', group: 'customers' },
  { id: 'team', to: '/platform/team', capability: 'team.read', group: 'company' },
  { id: 'audit', to: '/platform/audit', capability: 'audit.read', group: 'company' },
  { id: 'settings', to: '/platform/settings', capability: 'settings.manage', group: 'company' },
  { id: 'pricing', to: '/platform/pricing', capability: 'pricing.manage', group: 'company' },
  { id: 'templates', to: '/platform/message-templates', capability: 'templates.manage', group: 'company' },
  { id: 'profile', to: '/platform/profile', group: 'me' },
]

export const PLATFORM_NAV_GROUPS: PlatformNavItem['group'][] = ['overview', 'customers', 'sales', 'accounts', 'company', 'me']
