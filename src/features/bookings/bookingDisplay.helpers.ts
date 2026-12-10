import type {
  BackendBookingStatus,
  BookingListItem,
} from '../schedule/scheduleApi.types'
import { bookingStatusCopy } from '../../shared/copy/appCopy'
import { hasPositiveRemainingAmount } from './bookingPayment.helpers'
import { hasActiveRecurrence } from './bookingRecurrence.helpers'
import { APP_DISPLAY_LOCALE } from '../../shared/utils/locale'

const arabicDateTimeFormatter = new Intl.DateTimeFormat(APP_DISPLAY_LOCALE, {
  day: 'numeric',
  month: 'long',
  timeZone: 'Africa/Cairo',
  weekday: 'long',
})

const arabicTimeFormatter = new Intl.DateTimeFormat(APP_DISPLAY_LOCALE, {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Cairo',
})

/** Canonical Booking status labels for History, filters, audit, and closing rows. */
export const bookingStatusLabels: Record<BackendBookingStatus, string> = {
  ...bookingStatusCopy,
}

function getOptionalBookingField(
  booking: BookingListItem,
  key: string,
): string | number | null {
  const value = (booking as unknown as Record<string, unknown>)[key]

  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }

  return null
}

function getBookingDateCandidate(booking: BookingListItem): string | null {
  const date = getOptionalBookingField(booking, 'date')

  return date ? String(date) : null
}

function parseBookingDateTime(
  value: string,
  fallbackDate?: string | null,
): Date | null {
  const dateTimeValue =
    value.includes('T') || !fallbackDate ? value : `${fallbackDate}T${value}`
  const date = new Date(dateTimeValue)

  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Formats booking time with weekday context for operational review surfaces.
 */
export function formatBookingDateTimeRangeWithWeekday(
  startTime: string,
  endTime: string,
  fallbackDate?: string | null,
): string {
  const startDate = parseBookingDateTime(startTime, fallbackDate)
  const endDate = parseBookingDateTime(endTime, fallbackDate)

  if (!startDate || !endDate) {
    return `${startTime} - ${endTime}`
  }

  return `${arabicDateTimeFormatter.format(startDate)} · ${arabicTimeFormatter.format(
    startDate,
  )} - ${arabicTimeFormatter.format(endDate)}`
}

/** Backend ISO instant → Egypt-local weekday + date. Never add 7 days locally. */
export function formatBookingDateWithWeekday(
  value: string,
  fallbackDate?: string | null,
): string {
  const date = parseBookingDateTime(value, fallbackDate)

  return date ? arabicDateTimeFormatter.format(date) : value
}

/** Backend ISO instants → Egypt-local 12-hour range. */
export function formatBookingTimeRange(
  startTime: string,
  endTime: string,
  fallbackDate?: string | null,
): string {
  const startDate = parseBookingDateTime(startTime, fallbackDate)
  const endDate = parseBookingDateTime(endTime, fallbackDate)

  if (!startDate || !endDate) {
    return `${startTime} - ${endTime}`
  }

  return `${arabicTimeFormatter.format(startDate)} – ${arabicTimeFormatter.format(endDate)}`
}

export function getBookingCourtLabel(
  booking: BookingListItem,
  explicitCourtName?: string | null,
): string {
  if (explicitCourtName) {
    return explicitCourtName
  }

  const courtName = getOptionalBookingField(booking, 'court_name')

  if (courtName) {
    return String(courtName)
  }

  return `ملعب #${booking.court}`
}

export function getBookingNotes(booking: BookingListItem): string | null {
  const notes = getOptionalBookingField(booking, 'notes')
  const noteText = notes === null || notes === undefined ? '' : String(notes)

  return noteText.trim() ? noteText : null
}

export function getBookingDateFallback(booking: BookingListItem): string | null {
  return getBookingDateCandidate(booking)
}

export function hasRemainingAmount(booking: BookingListItem): boolean {
  return hasPositiveRemainingAmount(booking.remaining_amount)
}

/**
 * Formats the backend-owned HOLD deadline without making lifecycle decisions.
 * A missing/invalid value stays silent because Court policy is not a deadline.
 *
 * Copy stays a remaining-time countdown. Production expiry still depends on
 * `python manage.py expire_hold_bookings` being scheduled, so Booking details
 * must not promise automatic cancellation.
 */
export function formatHoldExpiryMessage(
  holdExpiresAt: string | null | undefined,
  now = new Date(),
): string | null {
  if (!holdExpiresAt) {
    return null
  }

  const deadline = new Date(holdExpiresAt)

  if (Number.isNaN(deadline.getTime())) {
    return null
  }

  const remainingMinutes = Math.ceil(
    (deadline.getTime() - now.getTime()) / (60 * 1000),
  )

  if (remainingMinutes <= 0) {
    return 'انتهت مهلة دفع العربون'
  }

  if (remainingMinutes < 60) {
    return remainingMinutes === 1
      ? 'متبقي دقيقة'
      : `متبقي ${remainingMinutes} دقيقة`
  }

  const remainingHours = Math.ceil(remainingMinutes / 60)

  if (remainingHours === 1) {
    return 'متبقي ساعة'
  }

  if (remainingHours === 2) {
    return 'متبقي ساعتين'
  }

  return `متبقي ${remainingHours} ساعات`
}

export function isBookingReadOnlyStatus(status: BackendBookingStatus): boolean {
  return ['COMPLETED', 'CANCELLED', 'NO_SHOW', 'EXPIRED'].includes(status)
}

export function canBookingAddPayment(status: BackendBookingStatus): boolean {
  return status === 'HOLD' || status === 'CONFIRMED'
}

export function canBookingComplete(status: BackendBookingStatus): boolean {
  return status === 'CONFIRMED'
}

export function canBookingNoShow(status: BackendBookingStatus): boolean {
  return status === 'CONFIRMED'
}

export function canBookingCancel(status: BackendBookingStatus): boolean {
  return status === 'CONFIRMED'
}

export function canBookingFreeHold(status: BackendBookingStatus): boolean {
  return status === 'HOLD'
}

export function canBookingEditCustomer(status: BackendBookingStatus): boolean {
  return status === 'HOLD' || status === 'CONFIRMED'
}

export function canBookingReschedule(
  booking: Pick<BookingListItem, 'status' | 'is_recurring' | 'recurrence_status'>,
): boolean {
  return canBookingEditCustomer(booking.status) && !hasActiveRecurrence(booking)
}
