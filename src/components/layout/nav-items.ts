import {
  BarChart3,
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
  { href: '/customers', labelKey: 'nav.customers', icon: Users },
  { href: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { href: '/halls', labelKey: 'nav.halls', icon: Package },
  { href: '/settings/team-users', labelKey: 'nav.staff', icon: UserRoundCog },
  { href: '/expenses', labelKey: 'nav.expenses', icon: ReceiptText },
  { href: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

const pageTitleEntries: Array<{ href: string; labelKey: string }> = [
  ...navItems,
  { href: '/calendar', labelKey: 'nav.calendar' },
  { href: '/pricing', labelKey: 'nav.pricing' },
]

function matchesPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/')
}

export function getPageTitleKey(pathname: string): string {
  const match = pageTitleEntries.find((entry) => matchesPath(pathname, entry.href))
  return match?.labelKey ?? 'nav.dashboard'
}
