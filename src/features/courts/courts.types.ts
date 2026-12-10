import type { CourtSurfaceType } from '../../shared/court/courtSurface'

export interface Court {
  id: number
  club: number
  name: string
  sport_type: string
  minimum_deposit: string
  cancellation_refund_notice_days: number | null
  slot_duration_minutes: number
  is_active: boolean
  requires_digital_payment_reference: boolean
  /**
   * Owner switch for player self-booking. Players can actually book only when
   * this is on, `minimum_deposit` > 0 and the court has an active payment
   * method (Backend `court_accepts_player_bookings`). Always sent by Backend
   * court list/detail; optional here so offline-cached courts and fixtures
   * from before the field read as "off".
   */
  player_booking_enabled?: boolean
  /** Total players on the pitch: 10 = خماسي, 12 = سداسي, 14 = سباعي. */
  players_count?: number
  /** Grass type; `''` until the owner sets it. */
  surface_type?: CourtSurfaceType | ''
  internal_hold_expiry_hours: number
  /** Public: players see it on the Public Schedule (Backend `Court.description`). */
  description?: string
  /** Read-only informational pricing status from Backend. Never used for price calculation. */
  pricing_configured?: boolean
  /** Read-only minimum slot price summary from Backend. Never used for price calculation. */
  minimum_slot_price?: string | null
  /** Read-only maximum slot price summary from Backend. Never used for price calculation. */
  maximum_slot_price?: string | null
}

export type CourtResponse = Court

export interface CourtPayload {
  name: string
  sport_type: string
  minimum_deposit: string
  cancellation_refund_notice_days: number | null
  slot_duration_minutes: number
  is_active?: boolean
  requires_digital_payment_reference?: boolean
  player_booking_enabled?: boolean
  players_count?: number
  surface_type?: CourtSurfaceType | ''
  internal_hold_expiry_hours?: number
  description?: string
}

export type CourtCreateInput = CourtPayload
export type CourtUpdateInput = Partial<CourtPayload>

/**
 * Server-processed image with Backend-derived public URLs.
 *
 * Backend owns storage: the frontend never builds image URLs or object keys.
 * `thumbnail_url` (≤640px) suits previews; `display_url` (≤1920px) suits detail.
 */
export interface CourtImageAsset {
  id: number
  display_url: string
  thumbnail_url: string
  width: number
  height: number
}

/**
 * One image attached to a Court.
 *
 * GET /api/v1/clubs/{club_slug}/courts/{court_id}/images/ returns these in
 * Backend `position` order; the first item is the Court's primary image.
 */
export interface CourtImage {
  id: number
  position: number
  image: CourtImageAsset
}

/**
 * Backend-authoritative monthly statistics for a court.
 *
 * GET /api/v1/clubs/{club_slug}/courts/{court_id}/monthly-statistics/?month=YYYY-MM
 */
export interface CourtMonthlyStatistics {
  month: string
  total_income: string
  total_bookings: number
}

export type CourtPaymentMethodType = 'INSTAPAY' | 'VODAFONE_CASH'

/**
 * A court's receiving account for player deposits.
 *
 * GET /api/v1/clubs/{club_slug}/courts/{court_id}/payment-methods/ (not
 * paginated). Admin/Owner manage them; Staff can read.
 */
export interface CourtPaymentMethod {
  id: number
  method_type: CourtPaymentMethodType
  receiver_number: string
  receiver_name: string
  payment_link: string
  is_active: boolean
  created: string
}

/** POST payment-methods/: adds the type's active method, replacing the old one. */
export interface CourtPaymentMethodCreateInput {
  method_type: CourtPaymentMethodType
  /** E.164, e.g. `+201012345678`. */
  receiver_number: string
  receiver_name: string
  /** InstaPay only, `https://…`; empty string when not used. */
  payment_link: string
}

/** Wanted active payment method of one type while editing court settings. */
export type CourtPaymentMethodDraft = CourtPaymentMethodCreateInput

/** One draft (or `null` = off) per method type. */
export type CourtPaymentMethodDrafts = Record<
  CourtPaymentMethodType,
  CourtPaymentMethodDraft | null
>
