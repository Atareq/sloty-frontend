import { describe, expect, it } from 'vitest'
import type { BookingListItem } from '../schedule/scheduleApi.types'
import {
  getBookingActionPresentation,
  type BookingActionCapabilities,
} from './bookingActionPresentation.helpers'

const allCapabilities: BookingActionCapabilities = {
  canAddPayment: true,
  canCancel: true,
  canComplete: true,
  canEditCustomer: true,
  canEndRecurrence: true,
  canFreeHold: true,
  canNoShow: true,
  canReschedule: true,
}

const now = new Date('2026-08-25T20:00:00Z')
const baseBooking: BookingListItem = {
  id: 1,
  court: 2,
  customer_name: 'أحمد محمد',
  start_time: '2026-08-25T18:00:00Z',
  end_time: '2026-08-25T19:00:00Z',
  status: 'CONFIRMED',
  paid_amount: '300.00',
  remaining_amount: '0.00',
  is_recurring: false,
  recurrence_status: null,
  previous_recurring_booking_id: null,
  next_recurring_booking_id: null,
}

describe('getBookingActionPresentation', () => {
  it('makes the HOLD deposit the primary action', () => {
    const result = getBookingActionPresentation(
      { ...baseBooking, status: 'HOLD', remaining_amount: '300.00' },
      allCapabilities,
      now,
    )

    expect(result.stateMessage).toBe('بانتظار العربون')
    expect(result.primaryAction).toEqual({
      type: 'PAYMENT',
      label: 'سجّل العربون وأكّد الحجز',
    })
    expect(result.primaryAction?.label).not.toBe('ضيف العربون وأكد الحجز')
    expect(result.primaryAction?.label).not.toBe('إضافة دفعة')
  })

  it('prioritizes collecting a positive balance over completion', () => {
    const result = getBookingActionPresentation(
      { ...baseBooking, remaining_amount: '150.00' },
      allCapabilities,
      now,
    )

    expect(result.stateMessage).toBe('الحجز خلص ولسه عليه 150 ج.م')
    expect(result.primaryAction).toEqual({
      type: 'PAYMENT',
      label: 'حصّل 150 ج.م',
    })
  })

  it('does not offer payment for an active fully-paid booking', () => {
    const result = getBookingActionPresentation(
      {
        ...baseBooking,
        start_time: '2026-08-26T18:00:00Z',
        end_time: '2026-08-26T19:00:00Z',
      },
      allCapabilities,
      now,
    )

    expect(result.stateMessage).toBe('مدفوع بالكامل')
    expect(result.primaryAction).toBeNull()
  })

  it('keeps «العربون مدفوع» when the remaining amount is unknown', () => {
    const result = getBookingActionPresentation(
      {
        ...baseBooking,
        start_time: '2026-08-26T18:00:00Z',
        end_time: '2026-08-26T19:00:00Z',
        remaining_amount: null,
      },
      allCapabilities,
      now,
    )

    expect(result.stateMessage).toBe('العربون مدفوع')
  })

  it('offers completion for an ended fully-paid booking', () => {
    const result = getBookingActionPresentation(
      baseBooking,
      allCapabilities,
      now,
    )

    expect(result.stateMessage).toBe('انتهى الموعد ولسه محتاج يتقفل')
    expect(result.primaryAction).toEqual({ type: 'COMPLETE', label: 'تم اللعب' })
    expect(result.parallelActions).toContain('NO_SHOW')
    expect(result.secondaryActions).not.toContain('NO_SHOW')
  })

  it.each(['COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'] as const)(
    'keeps %s read-only',
    (status) => {
      const result = getBookingActionPresentation(
        { ...baseBooking, status },
        allCapabilities,
        now,
      )

      expect(result.primaryAction).toBeNull()
      expect(result.secondaryActions).toEqual([])
      if (status === 'NO_SHOW') {
        expect(result.stateMessage).toBe('عدم حضور')
      }
      if (status === 'EXPIRED') {
        expect(result.stateMessage).toBe('انتهت المهلة')
      }
    },
  )

  it('only exposes cancellation when the implemented callback and lifecycle allow it', () => {
    expect(
      getBookingActionPresentation(baseBooking, allCapabilities, now)
        .secondaryActions,
    ).toContain('CANCEL')
    expect(
      getBookingActionPresentation(
        baseBooking,
        { ...allCapabilities, canCancel: false },
        now,
      ).secondaryActions,
    ).not.toContain('CANCEL')
  })

  it('keeps cancellation available because Backend ends active recurrence', () => {
    const result = getBookingActionPresentation(
      { ...baseBooking, is_recurring: true, recurrence_status: 'ACTIVE' },
      allCapabilities,
      now,
    )

    expect(result.secondaryActions).toContain('CANCEL')
    expect(result.parallelActions).toContain('NO_SHOW')
    expect(result.secondaryActions).toContain('END_RECURRENCE')
  })

  it('does not expose stop recurrence for non-active recurrence states', () => {
    for (const recurrenceStatus of ['RENEWED', 'ENDED'] as const) {
      expect(
        getBookingActionPresentation(
          { ...baseBooking, is_recurring: true, recurrence_status: recurrenceStatus },
          allCapabilities,
          now,
        ).secondaryActions,
      ).not.toContain('END_RECURRENCE')
    }
  })

  it('exposes customer edit for HOLD and CONFIRMED only', () => {
    expect(
      getBookingActionPresentation(
        { ...baseBooking, status: 'HOLD' },
        allCapabilities,
        now,
      ).secondaryActions,
    ).toContain('EDIT_CUSTOMER')
    expect(
      getBookingActionPresentation(baseBooking, allCapabilities, now)
        .secondaryActions,
    ).toContain('EDIT_CUSTOMER')
    expect(
      getBookingActionPresentation(
        { ...baseBooking, status: 'COMPLETED' },
        allCapabilities,
        now,
      ).secondaryActions,
    ).not.toContain('EDIT_CUSTOMER')
  })

  it('hides reschedule for active recurrence and terminal statuses', () => {
    expect(
      getBookingActionPresentation(baseBooking, allCapabilities, now)
        .secondaryActions,
    ).toContain('RESCHEDULE')
    expect(
      getBookingActionPresentation(
        { ...baseBooking, is_recurring: true, recurrence_status: 'ACTIVE' },
        allCapabilities,
        now,
      ).secondaryActions,
    ).not.toContain('RESCHEDULE')
    expect(
      getBookingActionPresentation(
        { ...baseBooking, status: 'CANCELLED' },
        allCapabilities,
        now,
      ).secondaryActions,
    ).not.toContain('RESCHEDULE')
  })
})
