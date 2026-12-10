import type { ScheduleBooking } from '../../schedule.types'
import { bookingStatusCopy } from '../../../../shared/copy/appCopy'
import { isFullyPaidAmount } from '../../../bookings/bookingPayment.helpers'

export type ScheduleSlotTone =
  | 'available'
  | 'unavailable'
  | 'reserved'
  | 'cancelled'
  | 'hold'
  | 'confirmed'
  | 'completed'
  | 'no_show'

export interface ScheduleSlotPresentation {
  label: string
  isClickable: boolean
  showRecurringIcon: boolean
  tone: ScheduleSlotTone
}

const fallbackLabels: Record<ScheduleBooking['status'], string> = {
  available: 'متاح',
  unavailable: 'غير متاح',
  recurring_reserved: 'محجوز',
  cancelled: 'ملغي',
  hold: 'بانتظار العربون',
  confirmed: bookingStatusCopy.CONFIRMED,
  completed: bookingStatusCopy.COMPLETED,
  no_show: 'عدم حضور',
}

const tones: Record<ScheduleBooking['status'], ScheduleSlotTone> = {
  available: 'available',
  unavailable: 'unavailable',
  recurring_reserved: 'reserved',
  cancelled: 'cancelled',
  hold: 'hold',
  confirmed: 'confirmed',
  completed: 'completed',
  no_show: 'no_show',
}

const OPENS_BOOKING_DETAILS: ReadonlySet<ScheduleBooking['status']> = new Set([
  'hold',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
  'recurring_reserved',
])

/** Keeps the Backend slot matrix out of the compact card markup. */
export function getScheduleSlotPresentation(
  slot: ScheduleBooking,
): ScheduleSlotPresentation {
  const isRecurringReservation = slot.status === 'recurring_reserved'
  const isFree = slot.status === 'available'
  const opensDetails =
    OPENS_BOOKING_DETAILS.has(slot.status) || Boolean(slot.booking)

  const isFullyPaid =
    slot.status === 'confirmed' && isFullyPaidAmount(slot.booking?.remaining_amount)

  return {
    label: isFullyPaid
      ? bookingStatusCopy.CONFIRMED_FULLY_PAID
      : fallbackLabels[slot.status] || slot.label || 'متاح',
    isClickable: isFree
      ? slot.isAvailable === true
      : opensDetails,
    showRecurringIcon:
      isRecurringReservation ||
      Boolean(slot.booking?.is_recurring) ||
      (isFree && slot.canStartRecurring === true),
    tone: tones[slot.status],
  }
}
