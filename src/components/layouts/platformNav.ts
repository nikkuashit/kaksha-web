/**
 * The company console menu: SECTIONS in the sidebar, each with TABS under the header (the same model as the school
 * admin shell, see navTypes.ts and SectionTabs). One list here; a new console page = one line below plus its route file.
 *
 * What a person sees follows their capabilities: a tab needs its capability, a section with no tab left disappears,
 * and a section's own link opens its first tab the person may open. `/platform/profile` is reached from the user menu,
 * not from a section (see PLATFORM_EXEMPT_PATHS).
 */
import {
  BarChart3, BookOpen, Building2, Cog, FileText, FlaskConical, Filter, Home, LayoutDashboard, LifeBuoy, LineChart, Megaphone,
  MessageSquare, Receipt, Repeat, School, ScrollText, Settings2, Tag, TrendingUp, UserPlus, Users, Wallet, type LucideIcon,
} from 'lucide-react'
import { can, type PlatformMe } from '../../services/api/platformApi'
import { resolveActiveNav, type ActiveNav, type NavItem, type NavSection } from './navTypes'

export const PLATFORM_ROOT = '/platform'

/** Pages that are not a tab of any section, on purpose. */
export const PLATFORM_EXEMPT_PATHS = ['/platform/profile'] as const

interface TabDef {
  id: string
  href: string
  icon: LucideIcon
  fallback: string
  /** Capability that unlocks the tab; none = every console member. */
  capability?: string
}

interface SectionDef {
  id: string
  icon: LucideIcon
  fallback: string
  tabs: TabDef[]
}

export const PLATFORM_SECTION_DEFS: SectionDef[] = [
  { id: 'overview', icon: LayoutDashboard, fallback: 'Overview', tabs: [
    { id: 'home', href: PLATFORM_ROOT, icon: Home, fallback: 'Home' },
    { id: 'business', href: '/platform/business', icon: BarChart3, fallback: 'Business', capability: 'dashboards.read' },
  ] },
  { id: 'customers', icon: Building2, fallback: 'Customers', tabs: [
    { id: 'schools', href: '/platform/schools', icon: School, fallback: 'Schools', capability: 'schools.read_basic' },
    { id: 'tickets', href: '/platform/tickets', icon: LifeBuoy, fallback: 'Tickets', capability: 'tickets.read' },
    { id: 'articles', href: '/platform/articles', icon: BookOpen, fallback: 'Help articles', capability: 'kb.write' },
  ] },
  { id: 'sales', icon: TrendingUp, fallback: 'Sales', tabs: [
    { id: 'leads', href: '/platform/leads', icon: UserPlus, fallback: 'Leads', capability: 'leads.read' },
    { id: 'trials', href: '/platform/trials', icon: FlaskConical, fallback: 'Trials', capability: 'demos.read' },
    { id: 'funnel', href: '/platform/funnel', icon: Filter, fallback: 'Funnel', capability: 'funnel.read' },
    { id: 'campaigns', href: '/platform/campaigns', icon: Megaphone, fallback: 'Campaigns', capability: 'campaigns.read' },
  ] },
  { id: 'accounts', icon: Wallet, fallback: 'Accounts', tabs: [
    { id: 'subscriptions', href: '/platform/subscriptions', icon: Repeat, fallback: 'Subscriptions', capability: 'subscriptions.read' },
    { id: 'invoices', href: '/platform/invoices', icon: Receipt, fallback: 'Invoices', capability: 'invoices.read' },
    { id: 'revenue', href: '/platform/revenue', icon: LineChart, fallback: 'Revenue', capability: 'reports.finance' },
    { id: 'usage', href: '/platform/usage', icon: MessageSquare, fallback: 'Message cost', capability: 'usage.read' },
  ] },
  { id: 'company', icon: Settings2, fallback: 'Company', tabs: [
    { id: 'team', href: '/platform/team', icon: Users, fallback: 'Team', capability: 'team.read' },
    { id: 'audit', href: '/platform/audit', icon: ScrollText, fallback: 'Audit', capability: 'audit.read' },
    { id: 'settings', href: '/platform/settings', icon: Cog, fallback: 'Settings', capability: 'settings.manage' },
    { id: 'pricing', href: '/platform/pricing', icon: Tag, fallback: 'Pricing', capability: 'pricing.manage' },
    { id: 'templates', href: '/platform/message-templates', icon: FileText, fallback: 'Message templates', capability: 'templates.manage' },
  ] },
]

/** The sections and tabs this person may use. While `me` is not loaded yet only Home shows (as before). */
export function buildPlatformSections(me: Pick<PlatformMe, 'capabilities' | 'everything'> | undefined): NavSection[] {
  const sections: NavSection[] = []
  for (const def of PLATFORM_SECTION_DEFS) {
    const items: NavItem[] = def.tabs
      .filter((tab) => !tab.capability || can(me as PlatformMe | undefined, tab.capability))
      .map((tab) => ({ id: tab.id, label: `layout.nav.${tab.id}`, fallback: tab.fallback, href: tab.href, icon: tab.icon }))
    if (items.length === 0) {
      continue
    }
    sections.push({ id: def.id, label: `layout.groups.${def.id}`, fallback: def.fallback, icon: def.icon, href: items[0].href, items })
  }
  return sections
}

/** Which section and tab owns a path. Home matches `/platform` exactly only; detail pages keep their tab. */
export function resolvePlatformNav(sections: NavSection[], pathname: string): ActiveNav | null {
  return resolveActiveNav(sections, pathname, PLATFORM_ROOT)
}
