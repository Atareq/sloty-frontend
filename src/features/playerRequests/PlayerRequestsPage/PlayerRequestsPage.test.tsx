import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../../../core/api/apiClient'
import { useAuth } from '../../../core/auth/useAuth'
import { listCourts } from '../../courts/courtsApi'
import { PlayerRequestsCountProvider } from '../PlayerRequestsCountProvider'
import { usePlayerRequestsCount } from '../playerRequestsCountContext'
import {
  acceptPlayerRequest,
  fetchAllPendingPlayerRequests,
  getPendingPlayerRequestsCount,
  rejectPlayerRequest,
} from '../playerRequestsApi'
import type { PendingPlayerRequest } from '../playerRequests.types'
import { PlayerRequestsPage } from './PlayerRequestsPage'

vi.mock('../../../core/auth/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../courts/courtsApi', () => ({
  listCourts: vi.fn(),
}))

vi.mock('../playerRequestsApi', () => ({
  acceptPlayerRequest: vi.fn(),
  fetchAllPendingPlayerRequests: vi.fn(),
  getPendingPlayerRequestsCount: vi.fn(),
  rejectPlayerRequest: vi.fn(),
  getPlayerProfileSummary: vi.fn(() => new Promise(() => {})),
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedFetchAll = vi.mocked(fetchAllPendingPlayerRequests)
const mockedAccept = vi.mocked(acceptPlayerRequest)
const mockedReject = vi.mocked(rejectPlayerRequest)
const mockedCount = vi.mocked(getPendingPlayerRequestsCount)
const mockedListCourts = vi.mocked(listCourts)

const court = (id: number, name: string) => ({
  id,
  club: 1,
  name,
  sport_type: 'FOOTBALL' as const,
  minimum_deposit: '50.00',
  cancellation_refund_notice_days: 1,
  slot_duration_minutes: 60,
  is_active: true,
  requires_digital_payment_reference: false,
  internal_hold_expiry_hours: 12,
})

function mockAuth(role: 'OWNER' | 'STAFF' | 'ADMIN', courtsCount = 1) {
  const courts = [court(1, 'ملعب 1'), court(2, 'ملعب 2')].slice(0, courtsCount)
  mockedListCourts.mockResolvedValue({ count: courts.length, next: null, previous: null, results: courts })
  mockedUseAuth.mockReturnValue({
    accessToken: 'token',
    claims: { user_id: 1 },
    currentUser: {
      id: 1,
      email: 'owner@example.com',
      first_name: 'Owner',
      last_name: 'User',
      phone_number: null,
      is_active: true,
      profile_role: role,
      account_created_by: null,
    },
    selectedClubSlug: 'nasr-club',
    accessibleClubs: [],
    accessibleCourts: [court(1, 'ملعب 1')],
    selectedCourtId: 1,
    selectCourt: vi.fn(),
    role,
    isAuthenticated: true,
    isOperational: true,
    isLoadingSession: false,
    isTokenExpired: false,
    sessionError: null,
    login: vi.fn(),
    logout: vi.fn(),
    selectClub: vi.fn(),
    clearSelectedClub: vi.fn(),
    refreshCurrentUser: vi.fn(),
    setTokens: vi.fn(),
  })
}

function makeRequest(
  id: number,
  overrides: Partial<PendingPlayerRequest> = {},
): PendingPlayerRequest {
  return {
    id,
    court: { id: 1, name: 'ملعب 1' },
    start_time: '2026-12-10T21:00:00+02:00',
    end_time: '2026-12-10T22:00:00+02:00',
    created: '2026-12-08T13:48:00+02:00',
    expected_deposit: '300.00',
    player: {
      id: 77,
      name: 'أحمد علي',
      phone: '+201002828648',
      rating: { average: '4.5', count: 8 },
    },
    proof: {
      method_type: 'INSTAPAY',
      receiver_number: '+201012345678',
      sender_phone: '+201002828648',
      receipt_url: 'https://example.com/receipt.png',
    },
    ...overrides,
  }
}

const nearest = makeRequest(412)
const later = makeRequest(415, {
  court: { id: 2, name: 'ملعب 2' },
  start_time: '2026-12-11T19:00:00+02:00',
  end_time: '2026-12-11T20:00:00+02:00',
  player: {
    id: 88,
    name: 'محمود سامي',
    phone: '+201112223334',
    rating: { average: null, count: 0 },
  },
  proof: {
    method_type: 'VODAFONE_CASH',
    receiver_number: '+201012345678',
    sender_phone: '+201112223334',
    receipt_url: null,
  },
})

function CountProbe() {
  const { count } = usePlayerRequestsCount()
  return <p data-testid="count-probe">{count}</p>
}

function renderPage(path = '/requests', withProvider = false) {
  const page = <PlayerRequestsPage />
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          element={
            withProvider ? (
              <PlayerRequestsCountProvider clubSlug="nasr-club">
                <CountProbe />
                {page}
              </PlayerRequestsCountProvider>
            ) : (
              page
            )
          }
          path="/requests"
        />
      </Routes>
    </MemoryRouter>,
  )
}

function getCard(name: string): HTMLElement {
  const card = screen.getAllByRole('article').find((item) =>
    within(item).queryByRole('button', { name: `بيانات اللاعب ${name}` }),
  )
  if (!card) throw new Error(`no card for ${name}`)
  return card
}

describe('PlayerRequestsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAuth('OWNER')
    mockedFetchAll.mockResolvedValue([nearest, later])
    mockedCount.mockResolvedValue(2)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders cards in Backend order with proof, sender, slot and player', async () => {
    renderPage()

    const cards = await screen.findAllByRole('article')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByRole('button', { name: 'بيانات اللاعب أحمد علي' })).toBeInTheDocument()
    expect(within(cards[1]).getByRole('button', { name: 'بيانات اللاعب محمود سامي' })).toBeInTheDocument()

    expect(screen.getByText('اتأكد إن التحويل وصل حسابك قبل ما تأكد')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'طلبين مستنيينك' })).toBeInTheDocument()
    expect(within(cards[0]).getByRole('button', { name: 'كبّر صورة التحويل' })).toBeInTheDocument()
    expect(within(cards[0]).getByText('0100 282 8648')).toBeInTheDocument()
    expect(within(cards[0]).getByText(/InstaPay/)).toBeInTheDocument()
    expect(within(cards[0]).getByText('ميعاد الحجز:')).toBeInTheDocument()
    expect(within(cards[0]).getByText('9:00 م')).toBeInTheDocument()
    expect(within(cards[0]).getByText('10:00 م')).toBeInTheDocument()
    expect(within(cards[0]).getByText('4.5')).toBeInTheDocument()
    expect(within(cards[1]).getByText(/لاعب جديد/)).toBeInTheDocument()
    expect(within(cards[1]).getByText('مفيش صورة تحويل')).toBeInTheDocument()
    // One court in the club: no court name on the cards.
    expect(screen.queryByText(/ملعب 1 ·/)).not.toBeInTheDocument()
    expect(mockedFetchAll).toHaveBeenCalledWith('nasr-club')
  })

  it('shows the court name when the club has more than one court', async () => {
    mockAuth('OWNER', 2)
    renderPage()

    expect(await screen.findByText('ملعب 1 ·')).toBeInTheDocument()
    expect(screen.getByText('ملعب 2 ·')).toBeInTheDocument()
  })

  it('opens the screenshot full screen', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click((await screen.findAllByRole('button', { name: 'كبّر صورة التحويل' }))[0])

    const zoom = screen.getByRole('dialog', { name: 'صورة التحويل' })
    expect(within(zoom).getByRole('img', { name: 'صورة التحويل' })).toHaveAttribute(
      'src',
      'https://example.com/receipt.png',
    )
    await user.click(within(zoom).getByRole('button', { name: 'اقفل الصورة' }))
    expect(screen.queryByRole('dialog', { name: 'صورة التحويل' })).not.toBeInTheDocument()
  })

  it('confirms with the full expected deposit, shrinks the card, then removes it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    mockedAccept.mockResolvedValue({} as never)
    renderPage('/requests', true)

    await screen.findAllByRole('article')
    await waitFor(() => expect(screen.getByTestId('count-probe')).toHaveTextContent('2'))
    await user.click(within(getCard('أحمد علي')).getByRole('button', { name: 'أيوه، وصل 300 ج.م' }))

    expect(mockedAccept).toHaveBeenCalledWith('nasr-club', 412, '300')
    const done = await screen.findByRole('status')
    expect(within(done).getByText('اتأكد الحجز')).toBeInTheDocument()
    expect(within(done).getByText(/عربون 300 ج.م/)).toBeInTheDocument()
    expect(screen.getByTestId('count-probe')).toHaveTextContent('1')
    expect(screen.getByRole('heading', { name: 'طلب واحد مستنيك' })).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.queryByText('اتأكد الحجز')).not.toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(1)
  })

  it('confirms another amount with a live button label', async () => {
    const user = userEvent.setup()
    mockedAccept.mockResolvedValue({} as never)
    renderPage()

    await screen.findAllByRole('article')
    const card = getCard('أحمد علي')
    await user.click(within(card).getByRole('button', { name: 'وصل مبلغ تاني' }))

    const input = within(card).getByLabelText('المبلغ اللي وصلك')
    expect(input).toHaveValue('300')
    await user.clear(input)
    await user.type(input, '250')
    await user.click(within(card).getByRole('button', { name: 'أكّد الحجز بـ 250 ج.م' }))

    expect(mockedAccept).toHaveBeenCalledWith('nasr-club', 412, '250')
  })

  it('asks for an amount above 0 when the field is empty or 0', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findAllByRole('article')
    const card = getCard('أحمد علي')
    await user.click(within(card).getByRole('button', { name: 'وصل مبلغ تاني' }))
    const input = within(card).getByLabelText('المبلغ اللي وصلك')

    await user.clear(input)
    await user.click(within(card).getByRole('button', { name: 'أكّد الحجز' }))
    expect(within(card).getByText('اكتب المبلغ اللي وصلك، لازم يكون أكبر من 0')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')

    await user.type(input, '0')
    await user.click(within(card).getByRole('button', { name: /أكّد الحجز/ }))
    expect(within(card).getByText('اكتب المبلغ اللي وصلك، لازم يكون أكبر من 0')).toBeInTheDocument()
    expect(mockedAccept).not.toHaveBeenCalled()

    await user.click(within(card).getByRole('button', { name: 'رجوع' }))
    expect(within(card).getByText('وصلك العربون؟')).toBeInTheDocument()
  })

  it('shows the Backend deposit_amount error under the amount field', async () => {
    const user = userEvent.setup()
    mockedAccept.mockRejectedValue(
      new ApiClientError('validation', 400, {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          deposit_amount: [{ code: 'max_value', message: 'المبلغ أكبر من سعر الحجز.' }],
        },
      }),
    )
    renderPage()

    await screen.findAllByRole('article')
    const card = getCard('أحمد علي')
    await user.click(within(card).getByRole('button', { name: 'أيوه، وصل 300 ج.م' }))

    expect(await within(card).findByText('المبلغ أكبر من سعر الحجز.')).toBeInTheDocument()
    expect(within(card).getByLabelText('المبلغ اللي وصلك')).toHaveValue('300')
  })

  it('opens the reject sheet with «التحويل ماوصلش» chosen and sends the chip text', async () => {
    const user = userEvent.setup()
    mockedReject.mockResolvedValue({} as never)
    renderPage()

    await screen.findAllByRole('article')
    await user.click(within(getCard('أحمد علي')).getByRole('button', { name: 'ماوصلش' }))

    const sheet = screen.getByRole('dialog', { name: 'رفض الطلب' })
    expect(within(sheet).getByRole('radio', { name: 'التحويل ماوصلش' })).toHaveAttribute('aria-checked', 'true')
    expect(within(sheet).getByRole('radio', { name: 'المبلغ مش كامل' })).toHaveAttribute('aria-checked', 'false')
    expect(within(sheet).getByRole('radio', { name: 'الميعاد مش متاح' })).toBeInTheDocument()

    await user.click(within(sheet).getByRole('button', { name: 'رفض الطلب' }))

    expect(mockedReject).toHaveBeenCalledWith('nasr-club', 412, 'التحويل ماوصلش')
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
    expect(screen.queryByRole('dialog', { name: 'رفض الطلب' })).not.toBeInTheDocument()
    expect(screen.getByText('اترفض الطلب')).toBeInTheDocument()
  })

  it('sends another chosen reason', async () => {
    const user = userEvent.setup()
    mockedReject.mockResolvedValue({} as never)
    renderPage()

    await screen.findAllByRole('article')
    await user.click(within(getCard('أحمد علي')).getByRole('button', { name: 'ماوصلش' }))
    const sheet = screen.getByRole('dialog', { name: 'رفض الطلب' })
    await user.click(within(sheet).getByRole('radio', { name: 'المبلغ مش كامل' }))
    await user.click(within(sheet).getByRole('button', { name: 'رفض الطلب' }))

    expect(mockedReject).toHaveBeenCalledWith('nasr-club', 412, 'المبلغ مش كامل')
  })

  it('shows Staff the cards without the deposit question', async () => {
    mockAuth('STAFF')
    renderPage()

    expect(await screen.findAllByRole('article')).toHaveLength(2)
    expect(screen.getByRole('heading', { name: 'طلبين مستنيين رد المالك' })).toBeInTheDocument()
    expect(screen.getByText('التأكيد والرفض للمالك بس.')).toBeInTheDocument()
    expect(screen.queryByText('وصلك العربون؟')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /أيوه، وصل/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'ماوصلش' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'بيانات اللاعب أحمد علي' })).toBeInTheDocument()
  })

  it('refreshes the list with a note when someone else already decided', async () => {
    const user = userEvent.setup()
    mockedAccept.mockRejectedValue(
      new ApiClientError('locked', 409, { code: 'TRANSACTION_BOOKING_LOCKED' }),
    )
    renderPage()

    await screen.findAllByRole('article')
    mockedFetchAll.mockResolvedValue([later])
    await user.click(within(getCard('أحمد علي')).getByRole('button', { name: 'أيوه، وصل 300 ج.م' }))

    expect(await screen.findByText('الطلب ده اتقرر من حد تاني. حدّثنا القائمة.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
    expect(mockedFetchAll).toHaveBeenCalledTimes(2)
  })

  it('scrolls to the request opened from the schedule', async () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    renderPage('/requests?booking=415')

    await screen.findAllByRole('article')
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1))
    expect(scrollIntoView.mock.contexts[0]).toBe(getCard('محمود سامي'))
  })

  it('shows an empty state', async () => {
    mockedFetchAll.mockResolvedValue([])
    renderPage()

    expect(await screen.findByText('مفيش طلبات مستنياك')).toBeInTheDocument()
  })
})
