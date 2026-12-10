import type { BookingBoardPeriod } from '../schedule/schedule.types'

/**
 * Public court availability slot as returned by the backend endpoint:
 * GET /api/v1/public/clubs/{club_slug}/courts/{court_id}/availability/
 *
 * This contract is strictly sanitized for guest access and contains no
 * customer names, phone numbers, notes, payments, booking IDs, or internal
 * statuses. `PENDING_REVIEW` means a player request waits for the court
 * manager (nobody else can book it). `price` is filled only when the court
 * accepts player bookings.
 */
export type PublicSlotAvailability = 'AVAILABLE' | 'UNAVAILABLE' | 'PENDING_REVIEW'

export interface PublicAvailabilitySlot {
  start_time: string
  end_time: string
  availability: PublicSlotAvailability
  price?: string | null
}

export type PlayerPaymentMethodType = 'INSTAPAY' | 'VODAFONE_CASH'

/** A court receiving account the player transfers the deposit to. */
export interface PublicPaymentMethod {
  id: number
  method_type: PlayerPaymentMethodType
  receiver_number: string
  receiver_name: string
  payment_link: string
}

/** Present only when the court accepts player self-booking. */
export interface PublicPlayerBooking {
  deposit_amount: string
  payment_methods: PublicPaymentMethod[]
}

export interface PublicAvailabilityCourt {
  id: number
  name: string
  /** `NATURAL_GRASS` / `ARTIFICIAL_GRASS`, or `null` until the owner sets it. */
  surface_type?: string | null
  /** Total players on the pitch: 10 = خماسي, 12 = سداسي, 14 = سباعي. */
  players_count?: number | null
  /** Owner-written public description, or `null` when empty. */
  description?: string | null
}

export interface PublicAvailabilityClub {
  id: number
  slug: string
  name: string
  phone_number?: string | null
}

export interface PublicCourtAvailabilityResponse {
  club: PublicAvailabilityClub
  court: PublicAvailabilityCourt
  date: string
  is_closed: boolean
  opens_at: string | null
  closes_at: string | null
  slot_duration_minutes: number
  slots: PublicAvailabilitySlot[]
  player_booking?: PublicPlayerBooking | null
}

/**
 * Processed slot for rendering in the public schedule board.
 */
export interface PublicScheduleSlot {
  id: string
  startTime: string
  endTime: string
  isAvailable: boolean
  /** A player request waits for the court manager (amber «قيد المراجعة»). */
  isPendingReview: boolean
  price: string | null
  period: BookingBoardPeriod
  raw: PublicAvailabilitySlot
}

export type PlayerBookingReviewStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED'

/** A player's own booking request (GET/POST player/booking-requests/). */
export interface PlayerBookingRequest {
  id: number
  review_status: PlayerBookingReviewStatus
  booking_status: string
  /** `phone_number` is E.164, "" or null when the Club has none. */
  club: { slug: string; name: string; phone_number: string | null }
  court: { id: number; name: string }
  start_time: string
  end_time: string
  total_price: string
  deposit_amount: string
  /** What the court manager recorded on confirm (may be below the deposit). */
  paid_amount: string
  payment_method: {
    id: number
    method_type: PlayerPaymentMethodType
    receiver_number: string
    receiver_name: string
  }
  sender_phone: string
  customer_name: string
  notes: string
  termination_reason: string
  created: string
}

export interface CreatePlayerBookingRequestPayload {
  clientRequestId: string
  startTime: string
  endTime: string
  customerName: string
  notes: string
  paymentMethodId: number
  senderPhone: string
  receiptImage: File
}

export interface PublicScheduleParams {
  date?: string
}

