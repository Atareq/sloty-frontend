import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AddBookingSheet } from './AddBookingSheet'
import { getPhoneValidationMessage } from '../../../../shared/copy/phoneValidation'
import { listClubPlayers } from '../../../players/playersApi'
import type { ClubPlayer } from '../../../players/players.types'
import { byTextContent } from '../../../../test/textContent'

vi.mock('../../../players/playersApi', () => ({
  listClubPlayers: vi.fn(),
}))

const mockedListClubPlayers = vi.mocked(listClubPlayers)

function makeClubPlayer(id: number, name: string, phone: string): ClubPlayer {
  return {
    id,
    display_name: name,
    phone_number: phone,
    player_profile: {
      id: id + 1000,
      phone_number: phone,
      full_name: name,
      verified: false,
      has_account: false,
      created_at: '2026-09-01T12:00:00Z',
      updated_at: '2026-09-01T12:00:00Z',
    },
    last_used_at: '2026-09-17T20:00:00Z',
  }
}

describe('AddBookingSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    document.documentElement.lang = 'ar'
  })
  it('requires customer name and phone before submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    expect(screen.getByRole('heading', { name: 'حجز جديد' }))
      .toBeInTheDocument()
    expect(screen.queryByText('حجز يدوي سريع')).not.toBeInTheDocument()
    expect(
      screen.queryByText('بعد حفظ الحجز يمكنك تسجيل دفعة أو تحرير الموعد.'),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(
      screen.getByText('اسم اللاعب مطلوب'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the customer phone placeholder as an example, not a value', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    const phoneInput = screen.getByLabelText('رقم الموبايل')

    expect(phoneInput).toHaveAttribute('placeholder', '01X XXX XXXX')
    expect(phoneInput).toHaveValue('')
  })

  it('disables recurrence controls when backend eligibility is unknown online', () => {
    render(
      <AddBookingSheet
        canStartRecurring={null}
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    expect(
      screen.getByRole('checkbox', { name: /ثبّت نفس الموعد كل أسبوع/ }),
    ).toBeDisabled()
    expect(
      screen.getByText(
        'التثبيت الأسبوعي يحتاج تحديث حديث للمعاد من السيرفر قبل اختياره.',
      ),
    ).toBeInTheDocument()
  })

  it('submits trimmed customer fields and omits empty notes', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      '  أحمد علي  ',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد علي',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('shows selected slot price as read-only context', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        slotPrice="350.00"
        startTime="18:00"
      />,
    )

    expect(screen.getByText('السعر 350 ج.م')).toBeInTheDocument()
    expect(screen.queryByLabelText('السعر')).not.toBeInTheDocument()
  })

  it('clarifies an exact midnight start in the selected-slot review', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="01:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="00:00"
      />,
    )

    expect(screen.getByText(byTextContent('1:00 ص - 12:00 ص'))).toHaveAttribute(
      'dir',
      'ltr',
    )
    expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveClass(
      'absolute',
      'left-2',
      'top-2',
    )
    const clarification = screen.getByText('منتصف الليل')
    expect(clarification).toHaveClass(
      'rounded-full',
      'bg-[var(--sloty-success-soft)]',
      'text-[var(--sloty-success)]',
    )
  })

  it('renders the title inside the current booking-header container', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="13:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="12:00"
      />,
    )

    const title = screen.getByRole('heading', { name: 'حجز جديد' })
    const clarification = screen.getByText('ظهرًا')

    expect(title).toBeInTheDocument()
    expect(title.parentElement).toHaveClass('sloty-green-surface')
    expect(clarification).toHaveClass('rounded-full')
  })

  it('clarifies an exact noon start in the selected-slot review', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="13:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="12:00"
      />,
    )

    expect(screen.getByText(byTextContent('1:00 م - 12:00 م'))).toHaveAttribute(
      'dir',
      'ltr',
    )
    const clarification = screen.getByText('ظهرًا')
    expect(clarification).toHaveClass(
      'rounded-full',
      'bg-[var(--sloty-success-soft)]',
      'text-[var(--sloty-success)]',
    )
  })

  it('renders normal selected-slot times in 12-hour format without clarification', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    expect(screen.getByText(byTextContent('7:00 م - 6:00 م'))).toHaveAttribute(
      'dir',
      'ltr',
    )
    expect(screen.queryByText('منتصف الليل')).not.toBeInTheDocument()
    expect(screen.queryByText('ظهرًا')).not.toBeInTheDocument()
  })

  it('uses outcome-based loading copy', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    expect(screen.getByRole('button', { name: 'جاري الحجز...' }))
      .toBeDisabled()
  })

  it('switches to local request copy and preserves allowed recurrence offline', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        canStartRecurring
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        offlineIntentMode
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    expect(
      screen.getByText('هنحاول نأكد الحجز تلقائيًا أول ما الإنترنت يرجع.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'احفظ طلب الحجز' }))
      .toBeInTheDocument()
    const recurringCheckbox = screen.getByRole('checkbox', {
      name: /ثبّت نفس الموعد كل أسبوع/,
    })
    expect(recurringCheckbox).not.toBeDisabled()
    expect(
      screen.getByText(
        'التثبيت الأسبوعي متاح طبقًا لآخر تحديث وسيتم التأكد منه عند رجوع الإنترنت.',
      ),
    ).toBeInTheDocument()

    await user.click(recurringCheckbox)
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد علي',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'احفظ طلب الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد علي',
      customer_phone: '+201012345678',
      is_recurring: true,
      notes: undefined,
    })
  })

  it('disables offline recurrence when eligibility is unknown', () => {
    render(
      <AddBookingSheet
        canStartRecurring={null}
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        offlineIntentMode
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    expect(
      screen.getByRole('checkbox', { name: /ثبّت نفس الموعد كل أسبوع/ }),
    ).toBeDisabled()
    expect(
      screen.getByText(
        'التثبيت الأسبوعي يحتاج إنترنت أو تحديث حديث للمعاد قبل حفظ الطلب.',
      ),
    ).toBeInTheDocument()
  })

  it('submits recurrence through one checkbox and one confirmation action', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        canStartRecurring
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await user.click(
      screen.getByRole('checkbox', {
        name: /ثبّت نفس الموعد كل أسبوع/,
      }),
    )
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد علي',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد علي',
      customer_phone: '+201012345678',
      is_recurring: true,
      notes: undefined,
    })
    expect(screen.queryByText('فحص الإتاحة')).not.toBeInTheDocument()
    expect(screen.queryByText('حجز مرة واحدة')).not.toBeInTheDocument()
    expect(screen.queryByText('حجز أسبوعي')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        'نفس اليوم والساعة هيتحجزوا للاعب ده كل أسبوع.',
      ),
    ).toBeInTheDocument()
  })

  it('explains a backend recurring conflict without offering an alternate start', () => {
    render(
      <AddBookingSheet
        canStartRecurring={false}
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        firstRecurringConflictStart="2026-09-08T18:00:00+03:00"
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        recurringBlockedReason="FUTURE_CONFLICT"
        startTime="18:00"
      />,
    )

    expect(
      screen.getByRole('checkbox', { name: /ثبّت نفس الموعد كل أسبوع/ }),
    ).toBeDisabled()
    expect(
      screen.getByText('غير متاح تثبيت الموعد لهذا الحجز.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/فيه حجز آخر يوم/)).toBeInTheDocument()
    expect(screen.queryByText('FUTURE_CONFLICT')).not.toBeInTheDocument()
    expect(screen.queryByText(/ابدأ من/)).not.toBeInTheDocument()
  })

  it('falls back safely for an unknown recurring blocked reason', () => {
    render(
      <AddBookingSheet
        canStartRecurring={false}
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        firstRecurringConflictStart="2026-09-08T18:00:00+03:00"
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        recurringBlockedReason="NEW_BACKEND_REASON"
        startTime="18:00"
      />,
    )

    expect(
      screen.getByText('غير متاح تثبيت الموعد لهذا الحجز.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('NEW_BACKEND_REASON')).not.toBeInTheDocument()
    expect(screen.queryByText(/فيه حجز آخر يوم/)).not.toBeInTheDocument()
  })

  it('blocks invalid phone numbers', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد علي',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(screen.getByText(getPhoneValidationMessage('INVALID_PHONE'))).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('requires a mobile number using the shared Arabic validation copy', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد علي',
    )
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(screen.getByText(getPhoneValidationMessage('REQUIRED'))).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows English phone validation copy when the application language is en', async () => {
    document.documentElement.lang = 'en'
    const user = userEvent.setup()
    const onSubmit = vi.fn()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'Ahmed',
    )
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))
    expect(screen.getByText('Mobile number is required')).toBeInTheDocument()

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))
    expect(screen.getByText('Enter a valid mobile number')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    document.documentElement.lang = 'ar'
  })

  it('shows backend field errors for customer name and phone', () => {
    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error="يرجى مراجعة البيانات المدخلة."
        fieldErrors={{
          customer_name: [
            {
              code: 'REQUIRED',
              message: 'اسم اللاعب مطلوب',
            },
          ],
          phone_number: [
            {
              code: 'INVALID_PHONE',
              message: 'رقم الهاتف غير صحيح من الخادم',
            },
          ],
        }}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    expect(screen.getByText('اسم اللاعب مطلوب')).toBeInTheDocument()
    expect(
      screen.getByText('رقم الهاتف غير صحيح من الخادم'),
    ).toBeInTheDocument()
  })

  it('protects dirty dismissal and preserves values while editing continues', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={onClose}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد',
    )
    await user.click(screen.getByRole('button', { name: 'إغلاق' }))

    expect(screen.getByText('عندك تعديلات لسه متحفظتش.')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'كمل التعديل' }))
    expect(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
    ).toHaveValue('أحمد')

    await user.click(screen.getByRole('button', { name: 'إغلاق' }))
    await user.click(screen.getByRole('button', { name: 'اخرج من غير حفظ' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('preserves raw unformatted phone while typing without live reformatting', async () => {
    const user = userEvent.setup()

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')

    await user.type(phoneInput, '+20 10 1234 5678')

    // Visible value must remain raw during editing
    expect(phoneInput).toHaveValue('+20 10 1234 5678')
  })

  it('normalizes local Egypt number to E.164 upon submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد علي',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد علي',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('normalizes formatted international number to E.164 upon submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'طارق',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '+20 10 1234 5678')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'طارق',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('normalizes with selected country context on submit and keeps raw text stable on country change', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'سالم',
    )
    await user.type(phoneInput, '0501234567')

    // Change country to Saudi Arabia
    const countryButton = screen.getByRole('button', { name: 'الدولة أو المنطقة' })
    await user.click(countryButton)
    const saudiOption = screen.getByRole('option', { name: /SA \+966/ })
    await user.click(saudiOption)

    // Raw input remains untouched
    expect(phoneInput).toHaveValue('0501234567')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    // Submitted payload receives SA-normalized E.164
    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'سالم',
      customer_phone: '+966501234567',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('normalizes phone to E.164 before saving offline booking intent', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        offlineIntentMode
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'عميل أوفلاين',
    )
    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'احفظ طلب الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'عميل أوفلاين',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('displays initial E.164 phone value stably and allows editing', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        initialValues={{
          customer_name: 'أحمد',
          customer_phone: '+201012345678',
          is_recurring: false,
        }}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    expect(phoneInput).toHaveValue('+201012345678')

    await user.clear(phoneInput)
    await user.type(phoneInput, '01112345678')
    expect(phoneInput).toHaveValue('01112345678')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد',
      customer_phone: '+201112345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('auto-fills latest used player name on complete phone and allows user override', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 77,
        display_name: 'كابتن محمود',
        phone_number: '01012345678',
        player_number: 7,
        player_profile: {
          id: 707,
          phone_number: '01012345678',
          full_name: 'كابتن محمود',
          verified: true,
          has_account: true,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-09-17T18:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(phoneInput, '01012345678')

    await waitFor(() => {
      expect(mockedListClubPlayers).toHaveBeenCalledWith('barcelona-fc', {
        search: '01012345678',
        order_by: '-last_used_at',
      })
    })

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => expect(nameCombobox).toHaveValue('كابتن محمود'))
    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    await waitFor(() => expect(screen.getByText('كابتن محمود')).toBeInTheDocument())
    await user.clear(nameCombobox)
    await user.type(nameCombobox, 'الاسم الذي أدخله المستخدم')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'الاسم الذي أدخله المستخدم',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('allows selecting an older saved player name from dropdown', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 101,
        display_name: 'طارق الأحدث',
        phone_number: '01012345678',
        player_number: 1,
        player_profile: {
          id: 1001,
          phone_number: '01012345678',
          full_name: 'طارق الأحدث',
          verified: true,
          has_account: true,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-09-17T20:00:00Z',
      },
      {
        id: 102,
        display_name: 'طارق الأقدم',
        phone_number: '01012345678',
        player_number: 2,
        player_profile: {
          id: 1002,
          phone_number: '01012345678',
          full_name: 'طارق الأقدم',
          verified: false,
          has_account: false,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-08-10T14:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')

    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    await waitFor(() => {
      expect(screen.getByText('طارق الأحدث')).toBeInTheDocument()
    })

    // Pick an older saved name explicitly from the suggestions.
    await user.click(screen.getByText('طارق الأقدم'))

    expect(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
    ).toHaveValue('طارق الأقدم')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'طارق الأقدم',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('preserves the entered name when the phone changes', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 55,
        display_name: 'علي حسن',
        phone_number: '01012345678',
        player_number: 5,
        player_profile: {
          id: 505,
          phone_number: '01012345678',
          full_name: 'علي حسن',
          verified: true,
          has_account: false,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-09-12T10:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(phoneInput, '01012345678')

    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    await waitFor(() => expect(screen.getByText('علي حسن')).toBeInTheDocument())
    const nameInput = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => expect(nameInput).toHaveValue('علي حسن'))
    await user.clear(nameInput)
    await user.type(nameInput, 'اسم يدوي')

    // Change phone to non-matching number
    await user.clear(phoneInput)
    await user.type(phoneInput, '01099999999')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'اسم يدوي',
      customer_phone: '+201099999999',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('submits brand-new custom name freely without club_player_id', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.type(
      screen.getByRole('combobox', { name: 'اسم اللاعب' }),
      'أحمد كابتن مخصص',
    )
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'أحمد كابتن مخصص',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('auto-fills default latest used player name and allows submitting as is without club_player_id', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 10,
        display_name: 'Ahmed Captain',
        phone_number: '01012345678',
        player_number: 10,
        player_profile: {
          id: 100,
          phone_number: '01012345678',
          full_name: 'Ahmed Captain',
          verified: true,
          has_account: true,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-09-20T18:00:00Z',
      },
      {
        id: 11,
        display_name: 'Ahmed Hassan',
        phone_number: '01012345678',
        player_number: 11,
        player_profile: {
          id: 101,
          phone_number: '01012345678',
          full_name: 'Ahmed Hassan',
          verified: false,
          has_account: false,
          created_at: '2026-09-01T12:00:00Z',
          updated_at: '2026-09-01T12:00:00Z',
        },
        last_used_at: '2026-09-10T18:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => {
      expect(nameCombobox).toHaveValue('Ahmed Captain')
    })

    // Submitting as is sends latest used name without club_player_id
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'Ahmed Captain',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('allows user override of auto-filled name and submits the new name', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 10,
        display_name: 'Ahmed Captain',
        phone_number: '01012345678',
        player_number: 10,
        player_profile: null,
        last_used_at: '2026-09-20T18:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => {
      expect(nameCombobox).toHaveValue('Ahmed Captain')
    })

    // User types a completely new name over the auto-fill
    await user.clear(nameCombobox)
    await user.type(nameCombobox, 'Ahmed New')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'Ahmed New',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('respects empty state when user clears the auto-filled name and does not restore it', async () => {
    const user = userEvent.setup()

    mockedListClubPlayers.mockResolvedValueOnce([
      {
        id: 10,
        display_name: 'Ahmed Captain',
        phone_number: '01012345678',
        player_number: 10,
        player_profile: null,
        last_used_at: '2026-09-20T18:00:00Z',
      },
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => {
      expect(nameCombobox).toHaveValue('Ahmed Captain')
    })

    // User deletes the auto-filled name
    await user.clear(nameCombobox)
    expect(nameCombobox).toHaveValue('')

    // Blur / click confirm
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    // Name was not automatically restored, required validation shows
    expect(nameCombobox).toHaveValue('')
    expect(screen.getByText('اسم اللاعب مطلوب')).toBeInTheDocument()
  })

  it('prevents repeated overwrites when phone is changed after user modifies the name', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers
      .mockResolvedValueOnce([
        {
          id: 10,
          display_name: 'Ahmed Captain',
          phone_number: '01012345678',
          player_number: 10,
          player_profile: null,
          last_used_at: '2026-09-20T18:00:00Z',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 20,
          display_name: 'Other Customer',
          phone_number: '01098765432',
          player_number: 20,
          player_profile: null,
          last_used_at: '2026-09-21T18:00:00Z',
        },
      ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(phoneInput, '01012345678')

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await waitFor(() => {
      expect(nameCombobox).toHaveValue('Ahmed Captain')
    })

    // User changes name to custom
    await user.clear(nameCombobox)
    await user.type(nameCombobox, 'Ahmed Authoritative')

    // User now types a different valid phone
    await user.clear(phoneInput)
    await user.type(phoneInput, '01098765432')

    // Wait for the second phone search to resolve
    await waitFor(() => {
      expect(mockedListClubPlayers).toHaveBeenCalledWith('barcelona-fc', {
        search: '01098765432',
        order_by: '-last_used_at',
      })
    })

    // Name must NOT be overwritten by 'Other Customer'
    expect(nameCombobox).toHaveValue('Ahmed Authoritative')

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'Ahmed Authoritative',
      customer_phone: '+201098765432',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('does not auto-fill on partial phone input', async () => {
    const user = userEvent.setup()

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    // Partial phone
    await user.type(phoneInput, '01012')

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    expect(nameCombobox).toHaveValue('')
    expect(mockedListClubPlayers).not.toHaveBeenCalled()
  })

  it('leaves name empty and allows manual entry when complete phone has no players in backend', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    mockedListClubPlayers.mockResolvedValueOnce([])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(phoneInput, '01012345678')

    await waitFor(() => {
      expect(mockedListClubPlayers).toHaveBeenCalledWith('barcelona-fc', {
        search: '01012345678',
        order_by: '-last_used_at',
      })
    })

    const nameCombobox = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    expect(nameCombobox).toHaveValue('')

    await user.type(nameCombobox, 'Mahmoud')
    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'Mahmoud',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
  })

  it('shows only names stored for the entered phone', async () => {
    const user = userEvent.setup()
    mockedListClubPlayers.mockResolvedValueOnce([
      makeClubPlayer(1, 'Ahmed Hassan', '01012345678'),
      makeClubPlayer(2, 'Ahmed Ali', '01012345678'),
      makeClubPlayer(3, 'Other Phone Name', '01098765432'),
    ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))

    expect(await screen.findByText('Ahmed Hassan')).toBeInTheDocument()
    expect(screen.getByText('Ahmed Ali')).toBeInTheDocument()
    expect(screen.queryByText('Other Phone Name')).not.toBeInTheDocument()
    expect(mockedListClubPlayers).toHaveBeenCalledWith('barcelona-fc', {
      search: '01012345678',
      order_by: '-last_used_at',
    })
    expect(
      mockedListClubPlayers.mock.calls.some((call) => call[1]?.search === 'Ahmed Hassan'),
    ).toBe(false)
  })

  it('drops the previous phone names when the phone number changes', async () => {
    const user = userEvent.setup()
    mockedListClubPlayers
      .mockResolvedValueOnce([
        makeClubPlayer(1, 'Ahmed Hassan', '01012345678'),
        makeClubPlayer(2, 'Ahmed Ali', '01012345678'),
      ])
      .mockResolvedValueOnce([
        makeClubPlayer(4, 'Sara Nabil', '01098765432'),
      ])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    const phoneInput = screen.getByLabelText('رقم الموبايل')
    await user.type(phoneInput, '01012345678')
    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    expect(await screen.findByText('Ahmed Hassan')).toBeInTheDocument()

    await user.clear(phoneInput)
    expect(screen.queryByText('Ahmed Hassan')).not.toBeInTheDocument()
    expect(screen.queryByText('Ahmed Ali')).not.toBeInTheDocument()

    await user.type(phoneInput, '01098765432')
    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    expect(await screen.findByText('Sara Nabil')).toBeInTheDocument()
    expect(screen.queryByText('Ahmed Hassan')).not.toBeInTheDocument()
    expect(screen.queryByText('Ahmed Ali')).not.toBeInTheDocument()
  })

  it('shows no name suggestions for a phone with no known names and still accepts a new name', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    mockedListClubPlayers.mockResolvedValueOnce([])

    render(
      <AddBookingSheet
        clubSlug="barcelona-fc"
        courtName="ملعب 1"
        dateLabel="الخميس، 2 يوليو"
        endTime="19:00"
        error={null}
        isSubmitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        startTime="18:00"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
    })

    await user.type(screen.getByLabelText('رقم الموبايل'), '01012345678')
    await waitFor(() => {
      expect(mockedListClubPlayers).toHaveBeenCalledWith('barcelona-fc', {
        search: '01012345678',
        order_by: '-last_used_at',
      })
    })

    const nameInput = screen.getByRole('combobox', { name: 'اسم اللاعب' })
    await user.click(screen.getByRole('button', { name: 'عرض قائمة اللاعبين' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.queryByText('مفيش لاعب محفوظ بالبيانات دي')).not.toBeInTheDocument()

    await user.type(nameInput, 'Mohamed Adel')
    expect(nameInput).toHaveValue('Mohamed Adel')
    expect(screen.queryByText('اسم اللاعب مطلوب')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'تأكيد الحجز' }))

    expect(onSubmit).toHaveBeenCalledWith({
      customer_name: 'Mohamed Adel',
      customer_phone: '+201012345678',
      is_recurring: false,
      notes: undefined,
    })
    expect(
      mockedListClubPlayers.mock.calls.every(
        (call) => call[1]?.search === '01012345678',
      ),
    ).toBe(true)
  })
})
