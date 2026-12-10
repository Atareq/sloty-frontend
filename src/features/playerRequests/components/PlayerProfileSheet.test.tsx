import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../../../core/api/apiClient'
import {
  blockPlayer,
  getPlayerProfileSummary,
  ratePlayer,
  unblockPlayer,
} from '../playerRequestsApi'
import type { PlayerProfileClubSummary } from '../playerRequests.types'
import { PlayerProfileSheet } from './PlayerProfileSheet'

vi.mock('../playerRequestsApi', () => ({
  blockPlayer: vi.fn(),
  getPlayerProfileSummary: vi.fn(),
  ratePlayer: vi.fn(),
  unblockPlayer: vi.fn(),
}))

const mockedSummary = vi.mocked(getPlayerProfileSummary)
const mockedRate = vi.mocked(ratePlayer)
const mockedBlock = vi.mocked(blockPlayer)
const mockedUnblock = vi.mocked(unblockPlayer)

function makeSummary(overrides: Partial<PlayerProfileClubSummary> = {}): PlayerProfileClubSummary {
  return {
    id: 77,
    name: 'أحمد علي',
    phone: '+201002828648',
    rating: { average: '4.5', count: 8, mine: null },
    can_rate: true,
    stats: { bookings: 12, no_shows: 1, cancellations: 0 },
    recent_bookings: [
      {
        id: 390,
        court_name: 'ملعب 1',
        start_time: '2026-12-03T21:00:00+02:00',
        status: 'COMPLETED',
        review_status: null,
      },
      {
        id: 391,
        court_name: 'ملعب 1',
        start_time: '2026-12-10T21:00:00+02:00',
        status: 'HOLD',
        review_status: 'PENDING',
      },
    ],
    is_blocked: false,
    ...overrides,
  }
}

function renderSheet(canManage = true) {
  render(
    <PlayerProfileSheet
      canManage={canManage}
      clubSlug="nasr-club"
      isOffline={false}
      onClose={vi.fn()}
      playerName="أحمد علي"
      playerProfileId={77}
    />,
  )
}

describe('PlayerProfileSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the player summary with counts and recent bookings', async () => {
    mockedSummary.mockResolvedValue(makeSummary())
    renderSheet()

    const sheet = await screen.findByRole('dialog', { name: 'بيانات اللاعب' })
    expect(await within(sheet).findByText('0100 282 8648')).toBeInTheDocument()
    expect(within(sheet).getByText('(8 تقييمات)')).toBeInTheDocument()
    expect(within(sheet).getByText('12')).toBeInTheDocument()
    expect(within(sheet).getByText('في كل الملاعب')).toBeInTheDocument()
    expect(within(sheet).getByText('آخر الحجوزات')).toBeInTheDocument()
    expect(within(sheet).getByText('تم اللعب')).toBeInTheDocument()
    // A player request still in review is not «بانتظار العربون».
    expect(within(sheet).getByText('قيد المراجعة')).toBeInTheDocument()
    expect(within(sheet).queryByText('بانتظار العربون')).not.toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: 'اتصل باللاعب' })).toHaveAttribute(
      'href',
      'tel:+201002828648',
    )
    expect(mockedSummary).toHaveBeenCalledWith('nasr-club', 77)
  })

  it('rates with stars when can_rate is true', async () => {
    const user = userEvent.setup()
    mockedSummary.mockResolvedValue(makeSummary())
    mockedRate.mockResolvedValue({ average: '4.4', count: 9, mine: 4 })
    renderSheet()

    await user.click(await screen.findByRole('radio', { name: '4 من 5' }))

    expect(mockedRate).toHaveBeenCalledWith('nasr-club', 77, 4)
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: '4 من 5' })).toHaveAttribute('aria-checked', 'true'),
    )
    expect(screen.getByText('(9 تقييمات)')).toBeInTheDocument()
  })

  it('shows the Backend message when rating is not allowed', async () => {
    const user = userEvent.setup()
    mockedSummary.mockResolvedValue(makeSummary())
    mockedRate.mockRejectedValue(
      new ApiClientError('تقدر تقيّم اللاعب بعد ما يحجز عندك', 403, {
        code: 'PLAYER_RATING_NOT_ALLOWED',
      }),
    )
    renderSheet()

    await user.click(await screen.findByRole('radio', { name: '5 من 5' }))

    expect(await screen.findByText('تقدر تقيّم اللاعب بعد ما يحجز عندك')).toBeInTheDocument()
  })

  it('shows a muted line instead of stars when can_rate is false', async () => {
    mockedSummary.mockResolvedValue(
      makeSummary({ can_rate: false, rating: { average: null, count: 0, mine: null } }),
    )
    renderSheet()

    expect(await screen.findByText('تقدر تقيّمه بعد أول حجز عندك')).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.getByText('لاعب جديد')).toBeInTheDocument()
  })

  it('blocks after the confirm sheet with an optional private reason', async () => {
    const user = userEvent.setup()
    mockedSummary.mockResolvedValue(makeSummary())
    mockedBlock.mockResolvedValue({ is_blocked: true })
    renderSheet()

    await user.click(await screen.findByRole('button', { name: 'حظر اللاعب' }))
    const confirm = screen.getByRole('dialog', { name: 'تحظر أحمد علي؟' })
    await user.type(within(confirm).getByLabelText('السبب (اختياري، ليك إنت بس)'), 'غاب مرتين')
    await user.click(within(confirm).getByRole('button', { name: 'حظر' }))

    expect(mockedBlock).toHaveBeenCalledWith('nasr-club', 77, 'غاب مرتين')
    expect(await screen.findByRole('button', { name: 'إلغاء الحظر' })).toBeInTheDocument()
    expect(screen.getByText('محظور')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'تحظر أحمد علي؟' })).not.toBeInTheDocument()
  })

  it('unblocks a blocked player', async () => {
    const user = userEvent.setup()
    mockedSummary.mockResolvedValue(makeSummary({ is_blocked: true }))
    mockedUnblock.mockResolvedValue({ is_blocked: false })
    renderSheet()

    await user.click(await screen.findByRole('button', { name: 'إلغاء الحظر' }))

    expect(mockedUnblock).toHaveBeenCalledWith('nasr-club', 77)
    expect(await screen.findByRole('button', { name: 'حظر اللاعب' })).toBeInTheDocument()
  })

  it('is read-only for Staff', async () => {
    mockedSummary.mockResolvedValue(makeSummary({ is_blocked: true }))
    renderSheet(false)

    expect(await screen.findByText('0100 282 8648')).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.queryByText('تقدر تقيّمه بعد أول حجز عندك')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'حظر اللاعب' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إلغاء الحظر' })).not.toBeInTheDocument()
  })
})
