import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../../../core/api/apiClient'
import { createPlayerBookingRequest } from '../publicScheduleApi'
import type {
  PlayerBookingRequest,
  PublicPlayerBooking,
  PublicScheduleSlot,
} from '../publicSchedule.types'
import { PublicBookingRequestSheet } from './PublicBookingRequestSheet'

vi.mock('../publicScheduleApi', () => ({
  createPlayerBookingRequest: vi.fn(),
}))

const mockedCreate = vi.mocked(createPlayerBookingRequest)

const slot: PublicScheduleSlot = {
  id: 'public-slot-2026-12-11-2100-2200',
  startTime: '21:00',
  endTime: '22:00',
  isAvailable: true,
  isPendingReview: false,
  price: '400.00',
  period: 'pm',
  raw: {
    start_time: '2026-12-11T21:00:00+02:00',
    end_time: '2026-12-11T22:00:00+02:00',
    availability: 'AVAILABLE',
    price: '400.00',
  },
}

const playerBooking: PublicPlayerBooking = {
  deposit_amount: '150.00',
  payment_methods: [
    {
      id: 7,
      method_type: 'INSTAPAY',
      receiver_number: '+201012345678',
      receiver_name: 'أحمد محمد',
      payment_link: 'https://ipn.eg/S/ahmed/instapay/abc',
    },
    {
      id: 8,
      method_type: 'VODAFONE_CASH',
      receiver_number: '+201007654321',
      receiver_name: 'ملعب النصر',
      payment_link: '',
    },
  ],
}

function renderSheet(onSubmitted = vi.fn()) {
  render(
    <PublicBookingRequestSheet
      accountPhone="+201001234567"
      clubSlug="al-nasr"
      courtId={3}
      courtName="ملعب النصر"
      dateLabel="الجمعة، 11 ديسمبر"
      defaultName="كريم حسن"
      isOpen
      onClose={vi.fn()}
      onSubmitted={onSubmitted}
      playerBooking={playerBooking}
      slot={slot}
    />,
  )
  return { onSubmitted }
}

describe('PublicBookingRequestSheet', () => {
  beforeEach(() => {
    mockedCreate.mockReset()
    sessionStorage.clear()
    URL.createObjectURL = vi.fn(() => 'blob:receipt')
    URL.revokeObjectURL = vi.fn()
  })

  it('shows the slot summary, deposit and account phone with a progress header', () => {
    renderSheet()

    // The range is bidi-isolated per time (<bdi>), so match the whole line.
    expect(
      screen.getByText(
        (_content, element) =>
          element?.tagName === 'P' && element.textContent === '10:00 م - 9:00 م',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/العربون 150/)).toBeInTheDocument()
    expect(screen.getByText('0100 123 4567')).toBeInTheDocument()
    expect(screen.getByDisplayValue('كريم حسن')).toBeInTheDocument()
    expect(screen.getByText(/الخطوة 2 من 3/)).toBeInTheDocument()
  })

  it('explains every missing field and keeps the main button enabled', async () => {
    const user = userEvent.setup()
    renderSheet()

    await user.click(screen.getByRole('button', { name: 'اطلب الحجز' }))

    expect(screen.getByText('اختار طريقة الدفع اللي حوّلت بيها')).toBeInTheDocument()
    expect(screen.getByText('اكتب الرقم اللي حوّلت منه')).toBeInTheDocument()
    expect(
      screen.getByText('ارفع صورة التحويل عشان الملعب يقدر يراجع الطلب'),
    ).toBeInTheDocument()
    expect(screen.getByText(/^فاضل:/)).toBeInTheDocument()
    expect(mockedCreate).not.toHaveBeenCalled()
  })

  it('InstaPay with a link offers the app hand-off; Vodafone Cash is copy-only', async () => {
    const user = userEvent.setup()
    renderSheet()

    await user.click(screen.getByRole('button', { name: /InstaPay/ }))
    expect(screen.getByRole('link', { name: /افتح InstaPay وحوّل/ })).toHaveAttribute(
      'href',
      'https://ipn.eg/S/ahmed/instapay/abc',
    )
    expect(screen.getByText('0101 234 5678')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /محفظة إلكترونية/ }))
    expect(screen.queryByRole('link', { name: /افتح InstaPay/ })).not.toBeInTheDocument()
    expect(screen.getByText('0100 765 4321')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'نسخ رقم المحفظة' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /محفظة إلكترونية/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('submits the request with the required sender phone and screenshot', async () => {
    const user = userEvent.setup()
    const created = { id: 551, review_status: 'PENDING' } as PlayerBookingRequest
    mockedCreate.mockResolvedValueOnce(created)
    const { onSubmitted } = renderSheet()

    await user.click(screen.getByRole('button', { name: /محفظة إلكترونية/ }))
    await user.type(screen.getByLabelText('الرقم اللي حوّلت منه'), '01001234567')
    const receipt = new File(['x'], 'receipt.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('صورة التحويل'), receipt)
    await user.click(screen.getByRole('button', { name: 'اطلب الحجز' }))

    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith(created))
    expect(mockedCreate).toHaveBeenCalledWith(
      'al-nasr',
      3,
      expect.objectContaining({
        startTime: '2026-12-11T21:00:00+02:00',
        endTime: '2026-12-11T22:00:00+02:00',
        customerName: 'كريم حسن',
        paymentMethodId: 8,
        senderPhone: '+201001234567',
        receiptImage: receipt,
      }),
    )
  })

  it('turns backend codes into the mistake and the fix', async () => {
    const user = userEvent.setup()
    mockedCreate.mockRejectedValueOnce(
      new ApiClientError('taken', 409, { code: 'BOOKING_SLOT_UNAVAILABLE' }),
    )
    renderSheet()

    await user.click(screen.getByRole('button', { name: /InstaPay/ }))
    await user.type(screen.getByLabelText('الرقم اللي حوّلت منه'), '01001234567')
    await user.upload(
      screen.getByLabelText('صورة التحويل'),
      new File(['x'], 'r.png', { type: 'image/png' }),
    )
    await user.click(screen.getByRole('button', { name: 'اطلب الحجز' }))

    expect(
      await screen.findByText('الميعاد ده اتحجز من شوية. اقفل واختار ميعاد تاني من الجدول.'),
    ).toBeInTheDocument()
  })

  it('tells a player blocked by the club to call the court', async () => {
    const user = userEvent.setup()
    mockedCreate.mockRejectedValueOnce(
      new ApiClientError('blocked', 403, { code: 'PLAYER_BLOCKED_BY_CLUB' }),
    )
    renderSheet()

    await user.click(screen.getByRole('button', { name: /InstaPay/ }))
    await user.type(screen.getByLabelText('الرقم اللي حوّلت منه'), '01001234567')
    await user.upload(
      screen.getByLabelText('صورة التحويل'),
      new File(['x'], 'r.png', { type: 'image/png' }),
    )
    await user.click(screen.getByRole('button', { name: 'اطلب الحجز' }))

    expect(
      await screen.findByText('مش هتقدر تحجز أونلاين في الملعب ده. كلّم الملعب.'),
    ).toBeInTheDocument()
  })
})
