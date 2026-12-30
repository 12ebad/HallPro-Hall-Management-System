import type { UserRole } from './types'

// App login accounts are Admin or Manager. Hall workers live in the separate
// Staff & Waiters module and do not have login accounts.
export const USER_ROLES: UserRole[] = ['admin', 'manager']

export function normalizeRole(value: unknown, fallback: UserRole = 'staff'): UserRole {
  return value === 'admin' || value === 'manager' || value === 'staff' ? value : fallback
}

export function canViewDashboard(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canViewReports(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManageBookings(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManageCustomers(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManagePayments(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManageExpenses(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManageStaff(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canViewPayments(role: UserRole): boolean {
  return role === 'admin' || role === 'manager'
}

export function canManagePricing(role: UserRole): boolean {
  return role === 'admin'
}

export function canManageHalls(role: UserRole): boolean {
  return role === 'admin'
}

export function canManageUsers(role: UserRole): boolean {
  return role === 'admin'
}

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + '/')
}

export function isAdminOnlyPath(pathname: string): boolean {
  return (
    matches(pathname, '/halls') ||
    matches(pathname, '/pricing') ||
    matches(pathname, '/settings/team-users')
  )
}

export function canAccessPath(role: UserRole, pathname: string): boolean {
  if (isAdminOnlyPath(pathname)) return role === 'admin'
  if (role === 'staff') {
    if (pathname === '/') return true
    return (
      matches(pathname, '/bookings') ||
      matches(pathname, '/calendar') ||
      matches(pathname, '/customers') ||
      matches(pathname, '/staff') ||
      matches(pathname, '/settings')
    )
  }
  if (role === 'manager') return true
  return true
}
