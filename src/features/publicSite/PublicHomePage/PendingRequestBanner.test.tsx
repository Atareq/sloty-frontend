import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listPlayerBookingRequests } from '../../publicSchedule/publicScheduleApi'
import type {
  PlayerBookingRequest,
  PlayerBookingReviewStatus,
} from '../../publicSchedule/publicSchedule.types'
import { PendingRequestBanner } from './PendingRequestBanner'

vi.mock('../../publicSchedule/publicScheduleApi', () => ({
  listPlayerBookingRequests: vi.fn(),
}))

const mockedList = vi.mocked(listPlayerBookingRequests)

function makeRequest(
  id: number,
  status: PlayerBookingReviewStatus,
  startTime: string,
  courtName: string,
): PlayerBookingRequest {
  return {
    id,
    review_status: status,
    court: { id, name: courtName },
    start_time: startTime,
  } as PlayerBookingRequest
}

function renderBanner() {
  return render(
    <MemoryRouter>
      <PendingRequestBanner />
    </MemoryRouter>,
  )
}

describe('PendingRequestBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the soonest request still waiting for the court and links to «طلباتي»', async () => {
    mockedList.mockResolvedValue({
      count: 3,
      next: null,
      previous: null,
      results: [
        makeRequest(1, 'PENDING', '2026-12-11T21:00:00+02:00', 'ملعب بعدين'),
        makeRequest(2, 'ACCEPTED', '2026-12-08T18:00:00+02:00', 'ملعب اتأكد'),
        makeRequest(3, 'PENDING', '2026-12-09T20:00:00+02:00', 'ملعب الشباب 1'),
      ],
    })
    renderBanner()

    const banner = await screen.findByTestId('home-pending-request')
    expect(banner).toHaveTextContent('طلبك مستني رد الملعب')
    expect(banner).toHaveTextContent('ملعب الشباب 1')
    expect(banner).toHaveTextContent('8:00 م')
    expect(banner).not.toHaveTextContent('ملعب بعدين')
    expect(banner).toHaveAttribute('href', '/my-bookings')
  })

  it('shows nothing when no request is waiting or the list fails', async () => {
    mockedList.mockResolvedValueOnce({
      count: 1,
      next: null,
      previous: null,
      results: [makeRequest(2, 'REJECTED', '2026-12-08T18:00:00+02:00', 'ملعب')],
    })
    const { unmount } = renderBanner()
    await waitFor(() => expect(mockedList).toHaveBeenCalledTimes(1))
    expect(screen.queryByTestId('home-pending-request')).not.toBeInTheDocument()
    unmount()

    mockedList.mockRejectedValueOnce(new Error('offline'))
    renderBanner()
    await waitFor(() => expect(mockedList).toHaveBeenCalledTimes(2))
    expect(screen.queryByTestId('home-pending-request')).not.toBeInTheDocument()
  })
})
