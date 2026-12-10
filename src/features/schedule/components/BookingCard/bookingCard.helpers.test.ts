import { describe, expect, it } from 'vitest'
import type { ScheduleBooking } from '../../schedule.types'
import { getScheduleSlotPresentation } from './bookingCard.helpers'

function occupiedSlot(
  date: string,
  startTime = '09:00',
): ScheduleBooking {
  return {
    id: `booking-${date}`,
    date,
    status: 'completed',
    startTime,
    endTime: '10:00',
    period: 'am',
    isAvailable: false,
    booking: {
      id: 10,
      court: 7,
      start_time: `${date}T${startTime}:00+03:00`,
      end_time: `${date}T10:00:00+03:00`,
      status: 'COMPLETED',
      is_recurring: false,
      recurrence_status: null,
      previous_recurring_booking_id: null,
      next_recurring_booking_id: null,
    },
  }
}

describe('getScheduleSlotPresentation clickability', () => {
  it('keeps backend-returned occupied slots interactive regardless of date', () => {
    expect(
      getScheduleSlotPresentation(occupiedSlot('2026-09-20')).isClickable,
    ).toBe(true)
    expect(
      getScheduleSlotPresentation(occupiedSlot('2026-09-22')).isClickable,
    ).toBe(true)
    expect(
      getScheduleSlotPresentation(occupiedSlot('2026-09-23')).isClickable,
    ).toBe(true)
  })

  it('does not use is_available or local time for occupied bookings', () => {
    expect(
      getScheduleSlotPresentation(occupiedSlot('2026-09-22', '08:00')).isClickable,
    ).toBe(true)
  })

  it('leaves free-slot clickability to backend is_available', () => {
    const freeSlot: ScheduleBooking = {
      id: 'free',
      date: '2026-09-22',
      status: 'available',
      startTime: '09:00',
      endTime: '10:00',
      period: 'am',
      isAvailable: true,
    }

    expect(
      getScheduleSlotPresentation(freeSlot).isClickable,
    ).toBe(true)
    expect(
      getScheduleSlotPresentation(
        { ...freeSlot, isAvailable: false },
      ).isClickable,
    ).toBe(false)
  })
})

describe('getScheduleSlotPresentation label', () => {
  function confirmedSlot(remaining: string): ScheduleBooking {
    const slot = occupiedSlot('2026-09-22')
    return {
      ...slot,
      status: 'confirmed',
      booking: { ...slot.booking!, status: 'CONFIRMED', remaining_amount: remaining },
    }
  }

  it('says «مدفوع بالكامل» for a confirmed booking with nothing left', () => {
    expect(getScheduleSlotPresentation(confirmedSlot('0.00')).label).toBe('مدفوع بالكامل')
  })

  it('keeps «العربون مدفوع» while something remains', () => {
    expect(getScheduleSlotPresentation(confirmedSlot('150.00')).label).toBe('العربون مدفوع')
  })
})
