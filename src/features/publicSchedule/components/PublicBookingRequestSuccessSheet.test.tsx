import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { PlayerBookingRequest } from '../publicSchedule.types'
import { PublicBookingRequestSuccessSheet } from './PublicBookingRequestSuccessSheet'

const request: PlayerBookingRequest = {
  id: 1,
  review_status: 'PENDING',
  booking_status: 'HOLD',
  club: { slug: 'testing', name: 'Testing', phone_number: '+201000000001' },
  court: { id: 1, name: 'Testing Main Court' },
  start_time: '2026-12-08T15:00:00+02:00',
  end_time: '2026-12-08T16:00:00+02:00',
  total_price: '600.00',
  deposit_amount: '300.00',
  paid_amount: '0.00',
  payment_method: {
    id: 1,
    method_type: 'INSTAPAY',
    receiver_number: '01000000000',
    receiver_name: 'Testing',
  },
  sender_phone: '+201002828648',
  customer_name: 'لاعب',
  notes: '',
  termination_reason: '',
  created: '2026-12-08T10:00:00+02:00',
}

function renderSheet(courtPhone: string | null) {
  return render(
    <MemoryRouter>
      <PublicBookingRequestSuccessSheet
        courtPhone={courtPhone}
        onClose={vi.fn()}
        request={request}
      />
    </MemoryRouter>,
  )
}

describe('PublicBookingRequestSuccessSheet', () => {
  it('keeps help closed under «عندك مشكلة؟» and has no call-center link', () => {
    renderSheet('+201022222221')

    const toggle = screen.getByRole('button', { name: 'عندك مشكلة؟' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'اتصل بالملعب' })).not.toBeInTheDocument()
    expect(screen.queryByText('كلّم خدمة العملاء')).not.toBeInTheDocument()
  })

  it('opens the refund note and a call to the court phone', async () => {
    const user = userEvent.setup()
    renderSheet('+201022222221')

    await user.click(screen.getByRole('button', { name: 'عندك مشكلة؟' }))

    expect(screen.getByText(/الملعب هيتواصل معاك ويرجعلك المبلغ/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'اتصل بالملعب' })).toHaveAttribute(
      'href',
      'tel:+201022222221',
    )
  })

  it('shows only the refund note when the court has no phone', async () => {
    const user = userEvent.setup()
    renderSheet(null)

    await user.click(screen.getByRole('button', { name: 'عندك مشكلة؟' }))

    expect(screen.getByText(/الملعب هيتواصل معاك ويرجعلك المبلغ/)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'اتصل بالملعب' })).not.toBeInTheDocument()
  })
})
