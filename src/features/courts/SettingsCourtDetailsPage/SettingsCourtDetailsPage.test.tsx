import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useImperativeHandle, type Ref } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../../../core/api/apiClient'
import type { AuthRole } from '../../../core/auth/auth.types'
import { useAuth } from '../../../core/auth/useAuth'
import { getClub, updateClub } from '../../clubs/clubsApi'
import type { CourtWorkingHoursSectionHandle } from '../components/CourtWorkingHoursSection/CourtWorkingHoursSection'
import {
  createCourtPaymentMethod,
  deactivateCourtPaymentMethod,
  getCourt,
  listCourtImages,
  listCourtPaymentMethods,
  replaceCourtPrimaryImage,
  updateCourt,
} from '../courtsApi'
import type { Court, CourtImage, CourtPaymentMethod } from '../courts.types'
import { SettingsCourtDetailsPage } from './SettingsCourtDetailsPage'

const hours = vi.hoisted(() => ({
  validate: vi.fn(() => true),
  save: vi.fn(async () => true),
  discard: vi.fn(),
}))

vi.mock('../../../core/auth/useAuth', () => ({ useAuth: vi.fn() }))

vi.mock('../../clubs/clubsApi', () => ({
  getClub: vi.fn(),
  updateClub: vi.fn(),
}))

vi.mock('../courtsApi', () => ({
  createCourtPaymentMethod: vi.fn(),
  deactivateCourtPaymentMethod: vi.fn(),
  getCourt: vi.fn(),
  listCourtImages: vi.fn(),
  listCourtPaymentMethods: vi.fn(),
  replaceCourtPrimaryImage: vi.fn(),
  updateCourt: vi.fn(),
}))

vi.mock('../components/CourtWorkingHoursSection/CourtWorkingHoursSection', () => ({
  CourtWorkingHoursSection: ({
    canEdit,
    embedded,
    onDirtyChange,
    ref,
  }: {
    canEdit: boolean
    embedded?: boolean
    onDirtyChange?: (dirty: boolean) => void
    ref?: Ref<CourtWorkingHoursSectionHandle>
  }) => {
    useImperativeHandle(ref, () => ({
      validate: hours.validate,
      save: hours.save,
      discard: () => {
        hours.discard()
        onDirtyChange?.(false)
      },
    }))
    return (
      <div>
        <span>{canEdit ? 'can-edit-hours' : 'cannot-edit-hours'}</span>
        <span>{embedded ? 'embedded-hours' : 'standalone-hours'}</span>
        <button onClick={() => onDirtyChange?.(true)} type="button">
          change-hours
        </button>
      </div>
    )
  },
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedGetClub = vi.mocked(getClub)
const mockedUpdateClub = vi.mocked(updateClub)
const mockedCreateMethod = vi.mocked(createCourtPaymentMethod)
const mockedDeactivateMethod = vi.mocked(deactivateCourtPaymentMethod)
const mockedGetCourt = vi.mocked(getCourt)
const mockedListCourtImages = vi.mocked(listCourtImages)
const mockedListMethods = vi.mocked(listCourtPaymentMethods)
const mockedReplaceImage = vi.mocked(replaceCourtPrimaryImage)
const mockedUpdateCourt = vi.mocked(updateCourt)

const baseCourt: Court = {
  id: 7,
  club: 1,
  name: 'ملعب 1',
  sport_type: 'FOOTBALL',
  minimum_deposit: '100.00',
  cancellation_refund_notice_days: 3,
  slot_duration_minutes: 60,
  is_active: true,
  requires_digital_payment_reference: false,
  player_booking_enabled: false,
  players_count: 10,
  internal_hold_expiry_hours: 12,
  description: '',
}

const wallet: CourtPaymentMethod = {
  id: 4,
  method_type: 'VODAFONE_CASH',
  receiver_number: '+201007654321',
  receiver_name: 'ملعب النصر',
  payment_link: '',
  is_active: true,
  created: '2026-12-05T10:00:00Z',
}

function courtImage(id: number, url: string): CourtImage {
  return {
    id,
    position: 0,
    image: {
      id: id + 100,
      display_url: url.replace('thumbnail', 'display'),
      thumbnail_url: url,
      width: 1200,
      height: 800,
    },
  }
}

function mockRole(role: AuthRole) {
  mockedUseAuth.mockReturnValue({
    accessToken: 'token',
    claims: { user_id: 1 },
    currentUser: null,
    selectedClubSlug: 'nasr-club',
    accessibleClubs: [],
    accessibleCourts: [],
    selectedCourtId: null,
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
  } as unknown as ReturnType<typeof useAuth>)
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/settings/courts/7']}>
      <Routes>
        <Route element={<SettingsCourtDetailsPage />} path="/settings/courts/:courtId" />
      </Routes>
    </MemoryRouter>,
  )
}

function saveButton() {
  return screen.getByRole('button', { name: 'احفظ كل التعديلات' })
}

async function openSection(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole('button', { name }))
}

describe('SettingsCourtDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hours.validate.mockReturnValue(true)
    hours.save.mockResolvedValue(true)
    window.URL.createObjectURL = vi.fn(() => 'blob:court-preview')
    window.URL.revokeObjectURL = vi.fn()
    mockRole('OWNER')
    mockedGetCourt.mockResolvedValue(baseCourt)
    mockedListCourtImages.mockResolvedValue([])
    mockedListMethods.mockResolvedValue([])
    mockedGetClub.mockResolvedValue({
      id: 1,
      name: 'نادي النصر',
      slug: 'nasr-club',
      city: 'nasr_city',
      address: 'شارع عباس العقاد',
      is_active: true,
    })
    mockedUpdateCourt.mockImplementation(async (_slug, _id, payload) => ({
      ...baseCourt,
      ...payload,
      cancellation_refund_notice_days: payload.cancellation_refund_notice_days ?? null,
    }))
    mockedUpdateClub.mockImplementation(async (_id, payload) => ({
      id: 1,
      name: 'نادي النصر',
      slug: 'nasr-club',
      city: 'nasr_city',
      address: payload.address,
      is_active: true,
    }))
  })

  it('shows three closed sections, the embedded hours editor and no save button', async () => {
    const user = userEvent.setup()
    renderPage()

    const details = await screen.findByRole('button', { name: 'بيانات الملعب' })
    const hoursToggle = screen.getByRole('button', { name: 'مواعيد العمل والأسعار' })
    const booking = screen.getByRole('button', { name: 'الحجز والدفع' })
    for (const toggle of [details, hoursToggle, booking]) {
      expect(toggle).toHaveAttribute('aria-expanded', 'false')
    }
    expect(screen.queryByLabelText('اسم الملعب')).not.toBeVisible()
    expect(screen.getByText('embedded-hours')).toBeInTheDocument()
    expect(screen.queryByTestId('court-settings-save')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /حفظ/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'رجوع للملاعب' })).toHaveAttribute(
      'href',
      '/settings/courts',
    )

    await user.click(details)

    expect(details).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByLabelText('اسم الملعب')).toBeVisible()
    expect(screen.getByLabelText('العنوان')).toHaveValue('شارع عباس العقاد')
    expect(screen.getByRole('radio', { name: 'خماسي' })).toHaveAttribute('aria-checked', 'true')
  })

  it('shows the floating save after a change and saves court details and the Club address together', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'بيانات الملعب')

    await user.clear(screen.getByLabelText('اسم الملعب'))
    await user.type(screen.getByLabelText('اسم الملعب'), 'ملعب النجيلة')
    await user.click(screen.getByRole('radio', { name: 'سداسي' }))
    await user.click(screen.getByRole('radio', { name: 'نجيلة طبيعية' }))
    await user.type(screen.getByLabelText('وصف الملعب (بيظهر للاعبين)'), 'إضاءة ليلية')
    await user.clear(screen.getByLabelText('العنوان'))
    await user.type(screen.getByLabelText('العنوان'), 'شارع مكرم عبيد')

    const save = saveButton()
    await user.click(save)

    await waitFor(() => expect(mockedUpdateCourt).toHaveBeenCalledTimes(1))
    expect(mockedUpdateCourt).toHaveBeenCalledWith('nasr-club', '7', {
      name: 'ملعب النجيلة',
      sport_type: 'FOOTBALL',
      minimum_deposit: '100',
      cancellation_refund_notice_days: 3,
      slot_duration_minutes: 60,
      is_active: true,
      requires_digital_payment_reference: false,
      player_booking_enabled: false,
      internal_hold_expiry_hours: 12,
      players_count: 12,
      surface_type: 'NATURAL_GRASS',
      description: 'إضاءة ليلية',
    })
    expect(mockedUpdateClub).toHaveBeenCalledWith(1, { address: 'شارع مكرم عبيد' })
    expect(hours.save).not.toHaveBeenCalled()
    expect(mockedReplaceImage).not.toHaveBeenCalled()
    expect(mockedCreateMethod).not.toHaveBeenCalled()
    expect(await screen.findByRole('button', { name: 'اتحفظ' })).toBeInTheDocument()
  })

  it('shows «تراجع» beside the save after a change and puts every section back without saving', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'بيانات الملعب')

    expect(screen.queryByTestId('court-settings-discard')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('اسم الملعب'))
    await user.type(screen.getByLabelText('اسم الملعب'), 'ملعب جديد')
    await user.clear(screen.getByLabelText('العنوان'))
    await user.type(screen.getByLabelText('العنوان'), 'شارع مكرم عبيد')
    await openSection(user, 'مواعيد العمل والأسعار')
    await user.click(screen.getByRole('button', { name: 'change-hours' }))

    const discard = screen.getByRole('button', { name: 'تراجع عن كل التعديلات' })
    expect(discard).toHaveTextContent('تراجع')
    expect(saveButton()).toBeInTheDocument()

    await user.click(discard)

    expect(screen.getByLabelText('اسم الملعب')).toHaveValue(baseCourt.name)
    expect(screen.getByLabelText('العنوان')).toHaveValue('شارع عباس العقاد')
    expect(hours.discard).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('court-settings-discard')).not.toBeInTheDocument()
    expect(screen.queryByTestId('court-settings-save')).not.toBeInTheDocument()
    expect(mockedUpdateCourt).not.toHaveBeenCalled()
    expect(mockedUpdateClub).not.toHaveBeenCalled()
    expect(hours.save).not.toHaveBeenCalled()
  })

  it('blocks saving with short field errors and opens the sections that need fixing', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'بيانات الملعب')
    await user.clear(screen.getByLabelText('اسم الملعب'))
    // Close it again: the error must reopen it.
    await user.click(screen.getByRole('button', { name: 'بيانات الملعب' }))
    await openSection(user, 'الحجز والدفع')
    await user.clear(screen.getByLabelText('أقل عربون'))
    await user.type(screen.getByLabelText('أقل عربون'), '-5')
    await user.clear(screen.getByLabelText('استرداد العربون (أيام قبل الميعاد)'))
    await user.type(screen.getByLabelText('استرداد العربون (أيام قبل الميعاد)'), '45')

    await user.click(saveButton())

    expect(screen.getByRole('alert')).toHaveTextContent('فيه حاجات محتاجة تتصلح')
    expect(screen.getByRole('button', { name: 'بيانات الملعب' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByText('اكتب اسم الملعب')).toBeInTheDocument()
    expect(screen.getByText('العربون لازم يكون رقم، صفر أو أكتر')).toBeInTheDocument()
    expect(screen.getByText('اكتب رقم من 0 لـ 30، أو سيبها فاضية')).toBeInTheDocument()
    expect(mockedUpdateCourt).not.toHaveBeenCalled()
  })

  it('saves booking settings, the player switch and receiving numbers in one press', async () => {
    const user = userEvent.setup()
    mockedListMethods.mockResolvedValueOnce([]).mockResolvedValueOnce([
      {
        ...wallet,
        id: 11,
      },
    ])
    renderPage()
    await openSection(user, 'الحجز والدفع')

    expect(screen.getByText('مقفول: اللاعبين بيشوفوا المواعيد بس.')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'اللاعبين يحجزوا أونلاين' }))
    await user.click(screen.getByRole('checkbox', { name: /طلب مرجع للدفع الإلكتروني/ }))
    await user.click(screen.getByRole('button', { name: 'إضافة فودافون كاش' }))
    await user.type(screen.getByRole('textbox', { name: 'رقم فودافون كاش' }), '01007654321')
    await user.type(screen.getByLabelText('اسم صاحب الحساب'), 'ملعب النصر')
    await user.click(screen.getByRole('button', { name: 'تمام' }))

    expect(screen.getByText('شغال: زرار الحجز ظاهر للاعبين.')).toBeInTheDocument()
    expect(mockedCreateMethod).not.toHaveBeenCalled()

    await user.click(saveButton())

    await waitFor(() => expect(mockedCreateMethod).toHaveBeenCalledTimes(1))
    expect(mockedCreateMethod).toHaveBeenCalledWith('nasr-club', '7', {
      method_type: 'VODAFONE_CASH',
      receiver_number: '+201007654321',
      receiver_name: 'ملعب النصر',
      payment_link: '',
    })
    expect(mockedUpdateCourt).toHaveBeenCalledWith(
      'nasr-club',
      '7',
      expect.objectContaining({
        player_booking_enabled: true,
        requires_digital_payment_reference: true,
      }),
    )
    expect(mockedUpdateClub).not.toHaveBeenCalled()
    expect(await screen.findByRole('button', { name: 'اتحفظ' })).toBeInTheDocument()
  })

  it('blocks a zero deposit while player booking is on and sends nothing', async () => {
    const user = userEvent.setup()
    mockedListMethods.mockResolvedValueOnce([wallet])
    renderPage()
    await openSection(user, 'الحجز والدفع')

    expect(screen.getByLabelText('أقل عربون')).toHaveValue('100')
    await user.click(screen.getByRole('checkbox', { name: 'اللاعبين يحجزوا أونلاين' }))
    await user.clear(screen.getByLabelText('أقل عربون'))
    await user.type(screen.getByLabelText('أقل عربون'), '0')

    expect(screen.getByText('مش شغال: العربون لازم يكون أكبر من 0.')).toBeInTheDocument()
    expect(screen.queryByText('شغال: زرار الحجز ظاهر للاعبين.')).not.toBeInTheDocument()

    await user.click(saveButton())

    expect(
      screen.getByText('لازم العربون يكون أكبر من 0 عشان اللاعبين يحجزوا أونلاين.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('أقل عربون')).toHaveAttribute('aria-invalid', 'true')
    expect(mockedUpdateCourt).not.toHaveBeenCalled()
    expect(mockedCreateMethod).not.toHaveBeenCalled()
  })

  it('says player booking is not working when no receiving number is active', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'الحجز والدفع')

    await user.click(screen.getByRole('checkbox', { name: 'اللاعبين يحجزوا أونلاين' }))

    expect(screen.getByText('مش شغال: ضيف رقم استلام عربون.')).toBeInTheDocument()
    expect(screen.queryByText('شغال: زرار الحجز ظاهر للاعبين.')).not.toBeInTheDocument()
  })

  it('deactivates a removed receiving number', async () => {
    const user = userEvent.setup()
    mockedListMethods.mockResolvedValueOnce([wallet]).mockResolvedValueOnce([])
    renderPage()
    await openSection(user, 'الحجز والدفع')

    await user.click(screen.getByRole('button', { name: 'تعديل فودافون كاش' }))
    await user.click(screen.getByRole('button', { name: 'شيل فودافون كاش' }))
    await user.click(saveButton())

    await waitFor(() => expect(mockedDeactivateMethod).toHaveBeenCalledWith('nasr-club', '7', 4))
    expect(mockedUpdateCourt).not.toHaveBeenCalled()
  })

  it('saves the hours before the court when the deposit is not lowered, and after it when lowered', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'مواعيد العمل والأسعار')
    await user.click(screen.getByRole('button', { name: 'change-hours' }))
    await openSection(user, 'الحجز والدفع')
    await user.clear(screen.getByLabelText('أقل عربون'))
    await user.type(screen.getByLabelText('أقل عربون'), '150')
    await user.click(saveButton())

    await waitFor(() => expect(mockedUpdateCourt).toHaveBeenCalledTimes(1))
    expect(hours.validate).toHaveBeenCalled()
    expect(hours.save.mock.invocationCallOrder[0]).toBeLessThan(
      mockedUpdateCourt.mock.invocationCallOrder[0],
    )
  })

  it('saves the court first when the deposit is lowered', async () => {
    const user = userEvent.setup()
    renderPage()
    await openSection(user, 'مواعيد العمل والأسعار')
    await user.click(screen.getByRole('button', { name: 'change-hours' }))
    await openSection(user, 'الحجز والدفع')
    await user.clear(screen.getByLabelText('أقل عربون'))
    await user.type(screen.getByLabelText('أقل عربون'), '50')
    await user.click(saveButton())

    await waitFor(() => expect(hours.save).toHaveBeenCalledTimes(1))
    expect(mockedUpdateCourt.mock.invocationCallOrder[0]).toBeLessThan(
      hours.save.mock.invocationCallOrder[0],
    )
  })

  it('does not save anything when the hours are invalid and opens the hours section', async () => {
    const user = userEvent.setup()
    hours.validate.mockReturnValue(false)
    renderPage()
    await openSection(user, 'مواعيد العمل والأسعار')
    await user.click(screen.getByRole('button', { name: 'change-hours' }))
    // Close it again: the error must reopen it.
    await user.click(screen.getByRole('button', { name: 'مواعيد العمل والأسعار' }))
    await user.click(saveButton())

    expect(screen.getByRole('button', { name: 'مواعيد العمل والأسعار' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(hours.save).not.toHaveBeenCalled()
  })

  it('keeps the parts that failed unsaved and still saves the rest', async () => {
    const user = userEvent.setup()
    mockedUpdateCourt.mockRejectedValueOnce(
      new ApiClientError('يرجى مراجعة البيانات المدخلة.', 400, {
        code: 'VALIDATION_ERROR',
        fieldErrors: { name: [{ code: 'unique', message: 'الاسم ده مستخدم.' }] },
      }),
    )
    renderPage()
    await openSection(user, 'بيانات الملعب')
    await user.type(screen.getByLabelText('اسم الملعب'), ' جديد')
    await user.clear(screen.getByLabelText('العنوان'))
    await user.type(screen.getByLabelText('العنوان'), 'عنوان جديد')
    await user.click(saveButton())

    expect(await screen.findByText('الاسم ده مستخدم.')).toBeInTheDocument()
    expect(mockedUpdateClub).toHaveBeenCalledWith(1, { address: 'عنوان جديد' })
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('فيه حاجات متحفظتش')
    expect(saveButton()).toBeEnabled()
  })

  it('previews a new picture locally and uploads it only on save', async () => {
    const user = userEvent.setup()
    mockedListCourtImages.mockResolvedValue([courtImage(3, 'https://cdn.test/thumbnail-3.jpg')])
    mockedReplaceImage.mockResolvedValue(courtImage(4, 'https://cdn.test/thumbnail-4.jpg'))
    renderPage()
    await openSection(user, 'بيانات الملعب')

    expect(screen.getByRole('img', { name: 'صورة الملعب' })).toHaveAttribute(
      'src',
      'https://cdn.test/thumbnail-3.jpg',
    )
    const file = new File(['img'], 'court.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('غيّر الصورة'), file)

    expect(screen.getByRole('img', { name: 'صورة الملعب' })).toHaveAttribute(
      'src',
      'blob:court-preview',
    )
    expect(mockedReplaceImage).not.toHaveBeenCalled()

    await user.click(saveButton())

    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'صورة الملعب' })).toHaveAttribute(
        'src',
        'https://cdn.test/thumbnail-4.jpg',
      ),
    )
    expect(mockedReplaceImage).toHaveBeenCalledWith('nasr-club', '7', file)
    expect(mockedUpdateCourt).not.toHaveBeenCalled()
  })

  it('shows a picture upload error inside the details section', async () => {
    const user = userEvent.setup()
    mockedReplaceImage.mockRejectedValueOnce(
      new ApiClientError('يرجى مراجعة البيانات المدخلة.', 400, {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          image: [{ code: 'invalid_image', message: 'الملف المرفوع ليس صورة صالحة.' }],
        },
      }),
    )
    renderPage()
    await openSection(user, 'بيانات الملعب')
    await user.upload(
      screen.getByLabelText('اختار صورة'),
      new File(['x'], 'court.jpg', { type: 'image/jpeg' }),
    )
    await user.click(saveButton())

    expect(await screen.findByText('الملف المرفوع ليس صورة صالحة.')).toBeInTheDocument()
  })

  it('is read-only for staff: no save button and disabled fields', async () => {
    const user = userEvent.setup()
    mockRole('STAFF')
    renderPage()

    expect(await screen.findByText('الإعدادات دي للعرض بس في حسابك.')).toBeInTheDocument()
    expect(screen.getByText('cannot-edit-hours')).toBeInTheDocument()
    await openSection(user, 'الحجز والدفع')
    expect(screen.getByLabelText('أقل عربون')).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'اللاعبين يحجزوا أونلاين' })).toBeDisabled()
    await openSection(user, 'مواعيد العمل والأسعار')
    await user.click(screen.getByRole('button', { name: 'change-hours' }))
    expect(screen.queryByTestId('court-settings-save')).not.toBeInTheDocument()
    expect(screen.queryByTestId('court-settings-discard')).not.toBeInTheDocument()
  })

  it('shows a short error when the receiving numbers fail to load', async () => {
    const user = userEvent.setup()
    mockedListMethods.mockRejectedValueOnce(new Error('network'))
    renderPage()
    await openSection(user, 'الحجز والدفع')

    expect(screen.getByText('معرفناش نحمّل الأرقام. افتح الصفحة تاني.')).toBeInTheDocument()
  })
})
