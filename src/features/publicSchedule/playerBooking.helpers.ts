import { getApiErrorCode } from '../../core/api/apiError.helpers'
import { formatTime12Hour } from '../schedule/scheduleBoard.helpers'
import {
  playerBookingErrorMessages,
  playerBookingFallbackError,
} from './playerBooking.copy'

/** "+201007654321" -> "0100 765 4321" (display only, rendered LTR). */
export function formatEgyptLocalPhone(e164: string): string {
  const digits = e164.replace(/[^\d+]/g, '')
  const local = digits.startsWith('+20') ? `0${digits.slice(3)}` : digits
  if (local.length === 11) {
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`
  }
  return local
}

/** Digits only, for copying into a payment app. */
export function toLocalPhoneDigits(e164: string): string {
  return formatEgyptLocalPhone(e164).replace(/\s/g, '')
}

/** Plain amount for copying ("150.00" -> "150", "150.50" -> "150.5"). */
export function toCopyableAmount(amount: string): string {
  const value = Number(amount)
  return Number.isFinite(value) ? String(value) : amount
}

/** Canonical booking time range: ONE LTR string "end - start". */
export function formatSlotTimeRange(startTime: string, endTime: string): string {
  return `${formatTime12Hour(endTime)} - ${formatTime12Hour(startTime)}`
}

export function getPlayerBookingErrorMessage(error: unknown): string {
  const code = getApiErrorCode(error)
  return (code && playerBookingErrorMessages[code]) || playerBookingFallbackError
}

/** A fresh idempotency key for one booking request attempt. */
export function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (char) =>
    (
      Number(char) ^
      (Math.floor(Math.random() * 16) >> (Number(char) / 4))
    ).toString(16),
  )
}
