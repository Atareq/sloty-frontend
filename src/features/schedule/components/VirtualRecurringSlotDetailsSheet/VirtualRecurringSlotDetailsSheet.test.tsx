import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ScheduleBooking } from '../../schedule.types'
import { VirtualRecurringSlotDetailsSheet } from './VirtualRecurringSlotDetailsSheet'
import { byTextContent } from '../../../../test/textContent'

const virtualSlot: ScheduleBooking = {
  id: 'slot-recurring',
  date: '2026-09-01',
  status: 'recurring_reserved',
  startTime: '20:00',
  endTime: '21:00',
  period: 'pm',
  slotPrice: '300.00',
  recurringAnchorBookingId: 120,
  recurringContext: {
    anchor_booking_id: 120,
    customer_name: 'أحمد محمد',
    customer_phone: '+201012345678',
    recurrence_status: 'ACTIVE',
  },
}

describe('VirtualRecurringSlotDetailsSheet', () => {
  it('shows virtual occurrence identity and stop-weekly without Booking actions', async () => {
    const user = userEvent.setup()
    const onEndRecurrence = vi.fn()

    render(
      <VirtualRecurringSlotDetailsSheet
        courtName="ملعب 1"
        onClose={vi.fn()}
        onEndRecurrence={onEndRecurrence}
        slot={virtualSlot}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'تفاصيل المعاد' }))
      .toBeInTheDocument()
    expect(screen.getByText('أحمد محمد')).toBeInTheDocument()
    expect(screen.getByText('0101 234 5678')).toBeInTheDocument()
    expect(screen.getByText(byTextContent('9:00 م - 8:00 م'))).toHaveAttribute(
      'dir',
      'ltr',
    )
    expect(screen.getByText('↻ محجوز أسبوعيًا')).toBeInTheDocument()
    expect(
      screen.getByText(
        'المعاد المعروض تكرار مستقبلي من الحجز الأسبوعي، وليس حجزًا جديدًا مستقلًا.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إيقاف الحجز الأسبوعي' }))
      .toBeInTheDocument()
    expect(screen.queryByText('••• خيارات أخرى')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إلغاء الحجز' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'سجّل العربون وأكّد الحجز' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إكمال' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'عدم حضور' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تعديل بيانات الحجز' }))
      .not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'تغيير الموعد' }))
      .not.toBeInTheDocument()
    expect(screen.queryByText('حجز #120')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'إيقاف الحجز الأسبوعي' }))
    expect(screen.getByRole('heading', { name: 'إيقاف الحجز الأسبوعي؟' }))
      .toBeInTheDocument()
    await user.click(
      screen.getAllByRole('button', { name: 'إيقاف الحجز الأسبوعي' }).at(-1)!,
    )
    expect(onEndRecurrence).toHaveBeenCalledWith(120)
  })

  it('uses the shared noon clarification for a selected recurring occurrence', () => {
    render(
      <VirtualRecurringSlotDetailsSheet
        courtName="ملعب 1"
        onClose={vi.fn()}
        onEndRecurrence={vi.fn()}
        slot={{ ...virtualSlot, endTime: '13:00', startTime: '12:00' }}
      />,
    )

    expect(screen.getByText(byTextContent('1:00 م - 12:00 م'))).toHaveAttribute(
      'dir',
      'ltr',
    )
    expect(screen.getByText('ظهرًا')).toBeInTheDocument()
  })
})
