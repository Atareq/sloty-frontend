import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPublicCourtAvailability } from '../publicScheduleApi'
import { getEgyptToday } from '../publicSchedule.helpers'
import type { PublicCourtAvailabilityResponse } from '../publicSchedule.types'
import { formatDateInputValue } from '../../../shared/utils/date'
import { PublicSchedulePage } from './PublicSchedulePage'

vi.mock('../publicScheduleApi', () => ({
  getPublicCourtAvailability: vi.fn(),
  createPlayerBookingRequest: vi.fn(),
}))

const authState = {
  currentUser: null as null | Record<string, unknown>,
  isAuthenticated: false,
  isOperational: false,
  isPlayer: false,
  isLoadingSession: false,
}
vi.mock('../../../core/auth/useAuth', () => ({ useAuth: () => authState }))

const mockedAvailability = vi.mocked(getPublicCourtAvailability)
const today = formatDateInputValue(getEgyptToday())

const response: PublicCourtAvailabilityResponse = {
  club: { id: 1, slug: 'al-nasr', name: 'نادي الشروق', phone_number: '+201001112222' },
  court: { id: 3, name: 'ملعب النصر' },
  date: today,
  is_closed: false,
  opens_at: '20:00',
  closes_at: '23:00',
  slot_duration_minutes: 60,
  slots: [
    {
      start_time: `${today}T21:00:00+02:00`,
      end_time: `${today}T22:00:00+02:00`,
      availability: 'AVAILABLE',
      price: '400.00',
    },
    {
      start_time: `${today}T22:00:00+02:00`,
      end_time: `${today}T23:00:00+02:00`,
      availability: 'PENDING_REVIEW',
      price: '400.00',
    },
  ],
  player_booking: {
    deposit_amount: '150.00',
    payment_methods: [
      {
        id: 8,
        method_type: 'VODAFONE_CASH',
        receiver_number: '+201007654321',
        receiver_name: 'ملعب النصر',
        payment_link: '',
      },
    ],
  },
}

function AuthTarget({ label }: { label: string }) {
  const location = useLocation()
  const state = location.state as { returnTo?: string } | null
  return (
    <p>
      {label}|{state?.returnTo}
    </p>
  )
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/public/al-nasr/courts/3/schedule']}>
      <Routes>
        <Route element={<PublicSchedulePage />} path="/public/:clubSlug/courts/:courtId/schedule" />
        <Route element={<AuthTarget label="signup" />} path="/signup" />
        <Route element={<AuthTarget label="login" />} path="/login" />
        <Route element={<p>staff schedule</p>} path="/schedule" />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PublicSchedulePage — player self-booking', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedAvailability.mockResolvedValue(response)
    window.HTMLElement.prototype.scrollIntoView = vi.fn()
    Object.assign(authState, {
      currentUser: null,
      isAuthenticated: false,
      isOperational: false,
      isPlayer: false,
    })
  })

  it('renders a pending player request as a disabled «قيد المراجعة» slot', async () => {
    renderPage()

    const pending = await screen.findByTestId('public-slot-22:00')
    expect(pending).toBeDisabled()
    expect(pending).toHaveTextContent('قيد المراجعة')
  })

  it('asks a guest to sign up and returns them to the same slot', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByTestId('public-slot-21:00'))
    await user.click(screen.getByRole('button', { name: 'اعمل حساب' }))

    const target = screen.getByText(/^signup\|/)
    const returnTo = target.textContent?.split('|')[1] ?? ''
    const url = new URL(returnTo, 'https://sloty.test')
    expect(url.pathname).toBe('/public/al-nasr/courts/3/schedule')
    expect(url.searchParams.get('date')).toBe(today)
    expect(url.searchParams.get('time')).toBe('21:00')
    expect(url.searchParams.get('book')).toBe('1')
  })

  it('opens the booking request sheet for a logged-in player', async () => {
    Object.assign(authState, {
      isAuthenticated: true,
      isPlayer: true,
      currentUser: { player: { full_name: 'كريم', phone_number: '+201001234567' } },
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByTestId('public-slot-21:00'))

    expect(screen.getByRole('dialog', { name: 'طلب حجز' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('كريم')).toBeInTheDocument()
  })

  it('gives a logged-in player the burger menu (طلباتي + logout) instead of the login button', async () => {
    Object.assign(authState, {
      isAuthenticated: true,
      isPlayer: true,
      currentUser: { player: { full_name: 'كريم', phone_number: '+201001234567' } },
    })
    const user = userEvent.setup()
    renderPage()

    await screen.findByTestId('public-slot-21:00')
    expect(screen.queryByTestId('public-schedule-login-button')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'فتح القائمة' }))

    const menu = screen.getByRole('dialog', { name: 'قائمة اللاعب' })
    expect(within(menu).getByText('كريم')).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'طلباتي' })).toHaveAttribute(
      'href',
      '/my-bookings',
    )
    expect(within(menu).getByRole('button', { name: 'تسجيل الخروج' })).toBeInTheDocument()
  })

  it('keeps the login button and no burger for guests', async () => {
    renderPage()

    await screen.findByTestId('public-slot-21:00')
    expect(screen.getByTestId('public-schedule-login-button')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'فتح القائمة' })).not.toBeInTheDocument()
  })

  it('sends staff to the operational schedule instead of booking', async () => {
    Object.assign(authState, { isAuthenticated: true, isOperational: true })
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByTestId('public-slot-21:00'))
    await user.click(screen.getByRole('button', { name: 'افتح الجدول' }))

    expect(screen.getByText('staff schedule')).toBeInTheDocument()
  })
})
