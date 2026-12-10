type AppRouteId = number | string

/**
 * Shared frontend route paths for navigation helpers and future Summary cards.
 */
export const appRoutes = {
  adminClubs: '/admin/clubs',
  adminUsers: '/admin/users',
  adminUserNew: '/admin/users/new',
  adminUserDetail: (id: AppRouteId) => `/admin/users/${id}`,
  auditLogs: '/audit-logs',
  bookings: '/bookings',
  dashboard: '/dashboard',
  /** Operational Booking/Schedule workspace. Visible Home destination. */
  home: '/schedule',
  playerRequests: '/requests',
  playerRequest: (bookingId: AppRouteId) => `/requests?booking=${bookingId}`,
  schedule: '/schedule',
  settlementDetail: (id: AppRouteId) => `/settlements/${id}`,
  settlementPreview: '/settlements/preview',
  settlements: '/settlements',
  settings: '/settings',
  settingsUsers: '/settings/users',
  transactions: '/transactions',
  noOperationalAccess: '/no-operational-access',
} as const
