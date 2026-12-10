import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listPlayerBookingRequests } from '../../publicSchedule/publicScheduleApi'
import type { PlayerBookingRequest } from '../../publicSchedule/publicSchedule.types'
import { MyBookingsPage } from './MyBookingsPage'

vi.mock('../../publicSchedule/publicScheduleApi', () => ({
  listPlayerBookingRequests: vi.fn(),
}))
vi.mock('../../../layout/PlayerMenu/PlayerMenu', () => ({ PlayerMenu: () => null }))

const mockedList = vi.mocked(listPlayerBookingRequests)

function makeRequest(overrides: Partial<PlayerBookingRequest>): PlayerBookingRequest {
  return {
    id: 1,
    review_status: 'PENDING',
    booking_status: 'HOLD',
    club: { slug: 'nasr', name: 'نادي النصر', phone_number: '+201000000001' },
    court: { id: 7, name: 'ملعب 1' },
    start_time: '2026-12-10T20:00:00+02:00',
    end_time: '2026-12-10T21:00:00+02:00',
    total_price: '600.00',
    deposit_amount: '300.00',
    paid_amount: '0.00',
    payment_method: {
      id: 1,
      method_type: 'INSTAPAY',
      receiver_number: '+201007654321',
      receiver_name: 'ملعب النصر',
    },
    sender_phone: '+201002828648',
    customer_name: 'كريم',
    notes: '',
    termination_reason: '',
    created: '2026-12-09T10:00:00+02:00',
    ...overrides,
  }
}

function renderPage(requests: PlayerBookingRequest[]) {
  mockedList.mockResolvedValue({ count: requests.length, next: null, previous: null, results: requests })
  render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  )
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows what was paid and what is left on a confirmed request', async () => {
    renderPage([
      makeRequest({ review_status: 'ACCEPTED', booking_status: 'CONFIRMED', paid_amount: '150.00' }),
    ])

    expect(await screen.findByText('المدفوع 150 ج.م')).toBeInTheDocument()
    expect(screen.getByText('الباقي 450 ج.م')).toBeInTheDocument()
    expect(screen.queryByText(/العربون/)).not.toBeInTheDocument()
  })

  it('hides «الباقي» when the confirmed request is fully paid', async () => {
    renderPage([
      makeRequest({ review_status: 'ACCEPTED', booking_status: 'CONFIRMED', paid_amount: '600.00' }),
    ])

    expect(await screen.findByText('المدفوع 600 ج.م')).toBeInTheDocument()
    expect(screen.queryByText(/الباقي/)).not.toBeInTheDocument()
  })

  it('keeps «العربون» on pending requests and calls the court from each card', async () => {
    renderPage([
      makeRequest({ id: 1 }),
      makeRequest({ id: 2, club: { slug: 'zamalek', name: 'نادي الزمالك', phone_number: '' } }),
    ])

    expect(await screen.findAllByText('العربون 300 ج.م')).toHaveLength(2)
    const calls = screen.getAllByRole('link', { name: 'اتصل بالملعب' })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toHaveAttribute('href', 'tel:+201000000001')
    expect(screen.queryByText(/خدمة العملاء/)).not.toBeInTheDocument()
  })
})
