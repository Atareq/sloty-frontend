import type { BackendBookingStatus } from '../schedule/scheduleApi.types'

export type PlayerRequestMethodType = 'INSTAPAY' | 'VODAFONE_CASH'

export interface PlayerRatingSummary {
  // null while nobody rated the player (count 0).
  average: string | null
  count: number
}

export interface PlayerProfileRating extends PlayerRatingSummary {
  mine: number | null
}

// GET clubs/{slug}/booking-requests/ item. `id` is the booking id.
export interface PendingPlayerRequest {
  id: number
  court: { id: number; name: string }
  start_time: string
  end_time: string
  created: string
  expected_deposit: string
  player: {
    // Player profile id (player-profiles/{id}/ routes).
    id: number
    name: string
    phone: string
    rating: PlayerRatingSummary
  }
  proof: {
    method_type: PlayerRequestMethodType
    receiver_number: string
    sender_phone: string
    receipt_url: string | null
  }
}

export interface PlayerProfileRecentBooking {
  id: number
  court_name: string
  start_time: string
  status: BackendBookingStatus
  /** Set only for player requests; "PENDING" = still waiting for review. */
  review_status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | null
}

// GET clubs/{slug}/player-profiles/{id}/summary/
export interface PlayerProfileClubSummary {
  id: number
  name: string
  phone: string
  rating: PlayerProfileRating
  can_rate: boolean
  stats: {
    bookings: number
    no_shows: number
    cancellations: number
  }
  recent_bookings: PlayerProfileRecentBooking[]
  is_blocked: boolean
}

export interface PlayerBlockState {
  is_blocked: boolean
}
