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
  { href: '/dashboard', labelKey: 'nav.calendar', icon: CalendarDays },
  { href: '/bookings', labelKey: 'nav.allBookings', icon: CalendarCheck2 },
  { href: '/customers', labelKey: 'nav.customers', icon: Users },
  { href: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { href: '/halls', labelKey: 'nav.items', icon: Package },
  { href: '/settings/team-users', labelKey: 'nav.staff', icon: UserRoundCog },
  { href: '/expenses', labelKey: 'nav.expenses', icon: ReceiptText },
  { href: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]
