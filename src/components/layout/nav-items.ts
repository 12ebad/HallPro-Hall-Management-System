import {
  CalendarCheck2,
  CalendarDays,
  Package,
  ReceiptText,
  Settings,
  UserRoundCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  labelKey: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { href: '/dashboard', labelKey: 'nav.dashboard', icon: CalendarDays },
  { href: '/bookings', labelKey: 'nav.bookings', icon: CalendarCheck2 },
  { href: '/calendar', labelKey: 'nav.calendar', icon: CalendarDays },
  { href: '/halls', labelKey: 'nav.halls', icon: Package },
  { href: '/customers', labelKey: 'nav.customers', icon: Users },
  { href: '/staff', labelKey: 'nav.staff', icon: UserRoundCog },
  { href: '/expenses', labelKey: 'nav.expenses', icon: ReceiptText },
  { href: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

const pageTitleEntries: Array<{ href: string; labelKey: string }> = [
  ...navItems,
  { href: '/pricing', labelKey: 'nav.pricing' },
  { href: '/settings/team-users', labelKey: 'team.title' },
]

function matchesPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/')
}

export function getPageTitleKey(pathname: string): string {
  // More specific paths must win (e.g. /settings/team-users before /settings).
  const sorted = [...pageTitleEntries].sort((a, b) => b.href.length - a.href.length)
  const match = sorted.find((entry) => matchesPath(pathname, entry.href))
  return match?.labelKey ?? 'nav.dashboard'
}
