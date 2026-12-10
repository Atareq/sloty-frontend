type ApiId = number | string

/**
 * Shared registry for agreed Sloty API endpoint paths.
 *
 * Keep components and feature pages dependent on these builders instead of
 * hardcoding URL strings. The paths stay relative to `API_BASE_URL`.
 */
export const apiEndpoints = {
  auth: {
    token: 'auth/token/',
    refresh: 'auth/token/refresh/',
    passwordChange: 'auth/password/change/',
    playerRegister: 'auth/player/register/',
    me: 'me/',
  },
  /** Logged-in player (role PLAYER) endpoints: only the player's own data. */
  player: {
    bookingRequests: 'player/booking-requests/',
    bookingRequestDetail: (id: ApiId) => `player/booking-requests/${id}/`,
    createBookingRequest: (clubSlug: string, courtId: ApiId) =>
      `player/clubs/${clubSlug}/courts/${courtId}/booking-requests/`,
  },
  /**
   * Resolves to `/api/system/version/` from the `/api/v1/` API base URL.
   * This system metadata route lives beside v1, not under it.
   */
  systemVersion: '../system/version/',
  egyptLocations: 'egypt-locations/',
  clubs: {
    list: 'clubs/',
    detail: (id: ApiId) => `clubs/${id}/`,
    auditLogs: {
      list: (clubSlug: string) => `clubs/${clubSlug}/audit-logs/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/audit-logs/${id}/`,
    },
    bookings: {
      list: (clubSlug: string) => `clubs/${clubSlug}/bookings/`,
      slots: (clubSlug: string) => `clubs/${clubSlug}/bookings/slots/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/`,
      cancellationPreview: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/cancellation-preview/`,
      cancel: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/cancel/`,
      complete: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/complete/`,
      /** Expire is deferred; the path is retained for the agreed backend contract. */
      expire: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/expire/`,
      noShow: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/no-show/`,
      endRecurrence: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/end-recurrence/`,
      recurrenceNext: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/recurrence-next/`,
      reschedule: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/reschedule/`,
      acceptPaymentProof: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/payment-proof/accept/`,
      rejectPaymentProof: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/bookings/${id}/payment-proof/reject/`,
    },
    bookingRequests: {
      list: (clubSlug: string) => `clubs/${clubSlug}/booking-requests/`,
    },
    bookingAttempts: {
      list: (clubSlug: string) => `clubs/${clubSlug}/booking-attempts/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/booking-attempts/${id}/`,
      dismiss: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/booking-attempts/${id}/dismiss/`,
    },
    courts: {
      list: (clubSlug: string) => `clubs/${clubSlug}/courts/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/courts/${id}/`,
      monthlyStatistics: (clubSlug: string, courtId: ApiId) =>
        `clubs/${clubSlug}/courts/${courtId}/monthly-statistics/`,
      workingHours: {
        detail: (clubSlug: string, courtId: ApiId) =>
          `clubs/${clubSlug}/courts/${courtId}/working-hours/`,
      },
      images: {
        list: (clubSlug: string, courtId: ApiId) =>
          `clubs/${clubSlug}/courts/${courtId}/images/`,
        detail: (clubSlug: string, courtId: ApiId, courtImageId: ApiId) =>
          `clubs/${clubSlug}/courts/${courtId}/images/${courtImageId}/`,
      },
      paymentMethods: {
        list: (clubSlug: string, courtId: ApiId) =>
          `clubs/${clubSlug}/courts/${courtId}/payment-methods/`,
        detail: (clubSlug: string, courtId: ApiId, paymentMethodId: ApiId) =>
          `clubs/${clubSlug}/courts/${courtId}/payment-methods/${paymentMethodId}/`,
      },
    },
    dashboard: {
      summary: (clubSlug: string) => `clubs/${clubSlug}/dashboard/summary/`,
    },
    players: {
      list: (clubSlug: string) => `clubs/${clubSlug}/players/`,
    },
    // Ids are player_profile_id, not ClubPlayer id.
    playerProfiles: {
      summary: (clubSlug: string, playerProfileId: ApiId) =>
        `clubs/${clubSlug}/player-profiles/${playerProfileId}/summary/`,
      rating: (clubSlug: string, playerProfileId: ApiId) =>
        `clubs/${clubSlug}/player-profiles/${playerProfileId}/rating/`,
      block: (clubSlug: string, playerProfileId: ApiId) =>
        `clubs/${clubSlug}/player-profiles/${playerProfileId}/block/`,
    },
    reports: {
      courtUsage: (clubSlug: string) =>
        `clubs/${clubSlug}/reports/court-usage/`,
    },
    settlements: {
      list: (clubSlug: string) => `clubs/${clubSlug}/settlements/`,
      preview: (clubSlug: string) =>
        `clubs/${clubSlug}/settlements/preview/`,
      unsettledSummary: (clubSlug: string) =>
        `clubs/${clubSlug}/settlements/unsettled-summary/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/settlements/${id}/`,
    },
    staff: {
      list: (clubSlug: string) => `clubs/${clubSlug}/staff/`,
      detail: (clubSlug: string, profileId: ApiId) =>
        `clubs/${clubSlug}/staff/${profileId}/`,
      courts: (clubSlug: string, profileId: ApiId) =>
        `clubs/${clubSlug}/staff/${profileId}/courts/`,
    },
    transactions: {
      list: (clubSlug: string) => `clubs/${clubSlug}/transactions/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/transactions/${id}/`,
      cancel: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/transactions/${id}/cancel/`,
    },
    transactionAttempts: {
      list: (clubSlug: string) => `clubs/${clubSlug}/transaction-attempts/`,
      detail: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/transaction-attempts/${id}/`,
      dismiss: (clubSlug: string, id: ApiId) =>
        `clubs/${clubSlug}/transaction-attempts/${id}/dismiss/`,
    },
  },
  users: {
    list: 'users/',
    detail: (id: ApiId) => `users/${id}/`,
  },
  public: {
    courtAvailability: (clubSlug: string, courtId: ApiId) =>
      `public/clubs/${clubSlug}/courts/${courtId}/availability/`,
    courts: 'public/courts/',
    courtsSearch: 'public/courts/search/',
  },
} as const
