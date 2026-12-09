import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDateInputValue, addDays } from '../../../shared/utils/date'
import { getEgyptToday } from '../../publicSchedule/publicSchedule.helpers'
import { listPublicCourts, searchPublicCourts } from '../publicDiscoveryApi'
import type { DiscoveryCourt, DiscoveryCourtPage } from '../publicDiscovery.types'
import { DiscoveryCourtList } from './DiscoveryCourtList'

vi.mock('../publicDiscoveryApi', () => ({
  listPublicCourts: vi.fn(),
  searchPublicCourts: vi.fn(),
}))

const mockedListPublicCourts = vi.mocked(listPublicCourts)
const mockedSearchPublicCourts = vi.mocked(searchPublicCourts)

function makeCourt(overrides: Partial<DiscoveryCourt> = {}): DiscoveryCourt {
  const courtId = overrides.courtId ?? 1
  const clubSlug = overrides.clubSlug ?? 'testing'

  return {
    key: `${clubSlug}:${courtId}`,
    courtId,
    courtName: 'Testing Main Court',
    clubSlug,
    clubName: 'Testing Club',
    addressLabel: 'شارع عباس العقاد، القاهرة',
    imageUrl: 'https://images.example/courts/1.jpg',
    matchingTimes: [],
    acceptsPlayerBooking: false,
    ...overrides,
  }
}

function makePage(
  courts: DiscoveryCourt[],
  hasNextPage = false,
): DiscoveryCourtPage {
  return { courts, totalCount: courts.length, hasNextPage }
}

function PublicScheduleProbe() {
  const { clubSlug, courtId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div>
      <p>
        جدول {clubSlug} {courtId}
      </p>
      <span data-testid="schedule-probe-search">{location.search}</span>
      <button onClick={() => navigate(-1)} type="button">
        رجوع للاكتشاف
      </button>
    </div>
  )
}

function renderList() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          element={
            <section>
              <h2 id="courts-heading">ملاعب كرة القدم</h2>
              <DiscoveryCourtList labelledBy="courts-heading" />
            </section>
          }
          path="/"
        />
        <Route
          element={<PublicScheduleProbe />}
          path="/public/:clubSlug/courts/:courtId/schedule"
        />
      </Routes>
    </MemoryRouter>,
  )
}

const todayValue = formatDateInputValue(getEgyptToday())
const tomorrowValue = formatDateInputValue(addDays(getEgyptToday(), 1))

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

async function selectFirstAvailableDay(user: ReturnType<typeof userEvent.setup>): Promise<string> {
  const dayOptions = await screen.findAllByTestId(/^discovery-day-option-/)
  const firstDayButton = dayOptions[0]
  const dateValue = firstDayButton?.getAttribute('data-date') ?? ''
  await user.click(firstDayButton!)
  return dateValue
}

describe('DiscoveryCourtList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Every filter change searches immediately, so tests may queue several
    // responses; reset them so nothing leaks into the next test.
    mockedListPublicCourts.mockReset()
    mockedSearchPublicCourts.mockReset()
  })

  it('shows a loading state, then real Courts with image, name, and address', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
    renderList()

    expect(screen.getByRole('status')).toHaveTextContent('جاري تحميل الملاعب...')
    expect(screen.queryByText('مفيش ملاعب متاحة حاليًا.')).not.toBeInTheDocument()

    const list = await screen.findByRole('list', { name: 'ملاعب كرة القدم' })
    const card = within(list).getByTestId('discovery-court-card')
    expect(within(card).getByRole('heading', { level: 3, name: 'Testing Main Court' }))
      .toBeInTheDocument()
    expect(within(card).getByText('شارع عباس العقاد، القاهرة')).toBeInTheDocument()
    expect(within(card).getByRole('img', { name: 'صورة Testing Main Court' }))
      .toHaveAttribute('src', 'https://images.example/courts/1.jpg')
    expect(within(card).queryByText('المواعيد المتاحة')).not.toBeInTheDocument()
    expect(mockedListPublicCourts).toHaveBeenCalledWith(
      { page: 1 },
      { signal: expect.any(AbortSignal) },
    )
  })

  it('renders only Backend fields on default browse: no price, rating, review, or availability text', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
    renderList()

    const card = await screen.findByTestId('discovery-court-card')
    for (const forbidden of ['ج.م', 'تقييم', 'مراجعة', 'متاح', 'غير متاح', 'نجوم']) {
      expect(card.textContent).not.toContain(forbidden)
    }
  })

  it('shows the grass type chip only when the owner set it', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(
      makePage([
        makeCourt({ surfaceType: 'NATURAL_GRASS', sizeLabel: 'خماسي' }),
        makeCourt({ key: 'testing:2', courtId: 2, courtName: 'Second Court' }),
      ]),
    )
    renderList()

    const cards = await screen.findAllByTestId('discovery-court-card')
    expect(within(cards[0]).getByText('نجيلة طبيعية')).toBeInTheDocument()
    expect(within(cards[0]).getByText('خماسي')).toBeInTheDocument()
    expect(within(cards[1]).queryByText(/نجيلة/)).not.toBeInTheDocument()
    expect(within(cards[1]).queryByText('خماسي')).not.toBeInTheDocument()
  })

  it('flags each Court picture with online booking or view-only', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(
      makePage([
        makeCourt({ acceptsPlayerBooking: true }),
        makeCourt({ key: 'testing:2', courtId: 2, courtName: 'Second Court' }),
      ]),
    )
    renderList()

    const cards = await screen.findAllByTestId('discovery-court-card')
    expect(within(cards[0]).getByTestId('discovery-booking-flag')).toHaveTextContent('احجز أونلاين')
    expect(within(cards[1]).getByTestId('discovery-booking-flag')).toHaveTextContent('المواعيد بس')
  })

  it('filters to Courts players can book online, then back to the full list', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts.mockResolvedValue(makePage([makeCourt()]))
    mockedSearchPublicCourts.mockResolvedValueOnce(
      makePage([
        makeCourt({
          key: 'testing:7',
          courtId: 7,
          courtName: 'ملعب أونلاين',
          acceptsPlayerBooking: true,
        }),
      ]),
    )
    renderList()

    await screen.findByRole('link', { name: 'Testing Main Court' })
    const toggle = screen.getByTestId('discovery-online-booking-toggle')
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(mockedSearchPublicCourts).toHaveBeenCalledWith(
      { date: null, times: [], playerBookingOnly: true, page: 1 },
      { signal: expect.any(AbortSignal) },
    )
    expect(
      await screen.findByRole('heading', { level: 3, name: 'ملاعب بتتحجز أونلاين' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ملعب أونلاين' })).toBeInTheDocument()

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(await screen.findByRole('link', { name: 'Testing Main Court' })).toBeInTheDocument()
    expect(mockedSearchPublicCourts).toHaveBeenCalledTimes(1)
  })

  it('keeps the online-booking filter when a day is picked, and says so when nothing matches', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
    mockedSearchPublicCourts.mockResolvedValue(makePage([]))
    renderList()

    await screen.findByRole('link', { name: 'Testing Main Court' })
    await user.click(screen.getByTestId('discovery-online-booking-toggle'))
    expect(await screen.findByText('مفيش ملاعب بتتحجز أونلاين حاليًا.')).toBeInTheDocument()

    await user.click(screen.getByTestId('discovery-day-trigger'))
    const selectedDate = await selectFirstAvailableDay(user)

    expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
      { date: selectedDate, times: [], playerBookingOnly: true, page: 1 },
      { signal: expect.any(AbortSignal) },
    )
  })

  it('shows a neutral placeholder when the Court has no image', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(
      makePage([makeCourt({ imageUrl: null })]),
    )
    renderList()

    const card = await screen.findByTestId('discovery-court-card')
    expect(within(card).queryByRole('img')).not.toBeInTheDocument()
    expect(within(card).getByTestId('discovery-court-image-placeholder'))
      .toHaveAttribute('aria-hidden', 'true')
  })

  it('falls back to the placeholder when the Backend image fails to load', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
    renderList()

    fireEvent.error(await screen.findByRole('img', { name: 'صورة Testing Main Court' }))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByTestId('discovery-court-image-placeholder')).toBeInTheDocument()
  })

  it('omits the address line when Backend has no location for the Court', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(
      makePage([makeCourt({ addressLabel: null })]),
    )
    renderList()

    const card = await screen.findByTestId('discovery-court-card')
    expect(card.querySelector('p')).toBeNull()
  })

  it('links each Court to its existing public schedule and navigates there', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts.mockResolvedValueOnce(
      makePage([makeCourt({ clubSlug: 'nasr-club', courtId: 7, courtName: 'ملعب النصر' })]),
    )
    renderList()

    const link = await screen.findByRole('link', { name: 'ملعب النصر' })
    expect(link).toHaveAttribute('href', '/public/nasr-club/courts/7/schedule')

    await user.click(link)
    expect(screen.getByText('جدول nasr-club 7')).toBeInTheDocument()
  })

  it('shows the empty state when Backend returns no Courts', async () => {
    mockedListPublicCourts.mockResolvedValueOnce(makePage([]))
    renderList()

    expect(await screen.findByText('مفيش ملاعب متاحة حاليًا.')).toBeInTheDocument()
    expect(screen.queryByTestId('discovery-court-card')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'إعادة المحاولة' })).not.toBeInTheDocument()
  })

  it('shows the error state without any Courts and retries on request', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts
      .mockRejectedValueOnce(new Error('Not found'))
      .mockResolvedValueOnce(makePage([makeCourt()]))
    renderList()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذر تحميل الملاعب الآن. حاول مرة أخرى.')
    expect(screen.queryByTestId('discovery-court-card')).not.toBeInTheDocument()
    expect(screen.queryByText('مفيش ملاعب متاحة حاليًا.')).not.toBeInTheDocument()

    await user.click(within(alert).getByRole('button', { name: 'إعادة المحاولة' }))

    expect(await screen.findByRole('link', { name: 'Testing Main Court' })).toBeInTheDocument()
    expect(mockedListPublicCourts).toHaveBeenCalledTimes(2)
  })

  it('loads the next page on request and hides the action on the last page', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts
      .mockResolvedValueOnce(makePage([makeCourt()], true))
      .mockResolvedValueOnce(
        makePage(
          [
            makeCourt(),
            makeCourt({ courtId: 2, courtName: 'Second Court' }),
          ],
          false,
        ),
      )
    renderList()

    await user.click(await screen.findByRole('button', { name: 'عرض ملاعب أكثر' }))

    expect(await screen.findByRole('link', { name: 'Second Court' })).toBeInTheDocument()
    expect(screen.getAllByTestId('discovery-court-card')).toHaveLength(2)
    expect(mockedListPublicCourts).toHaveBeenLastCalledWith(
      { page: 2 },
      { signal: expect.any(AbortSignal) },
    )
    expect(screen.queryByRole('button', { name: 'عرض ملاعب أكثر' })).not.toBeInTheDocument()
  })

  it('keeps loaded Courts and offers the action again when the next page fails', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts
      .mockResolvedValueOnce(makePage([makeCourt()], true))
      .mockRejectedValueOnce(new Error('Network'))
    renderList()

    await user.click(await screen.findByRole('button', { name: 'عرض ملاعب أكثر' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذر تحميل المزيد من الملاعب. حاول مرة أخرى.',
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'عرض ملاعب أكثر' })).toBeEnabled()
    })
    expect(screen.getAllByTestId('discovery-court-card')).toHaveLength(1)
  })


  describe('Day filter', () => {
    it('starts with «أي يوم» and «أي وقت» and no open panel', async () => {
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      expect(screen.getByTestId('discovery-day-trigger')).toHaveTextContent('أي يوم')
      expect(screen.getByTestId('discovery-day-trigger')).toHaveAttribute('aria-expanded', 'false')
      expect(screen.getByTestId('discovery-times-trigger')).toHaveTextContent('أي وقت')
      expect(screen.queryByTestId('discovery-day-panel')).not.toBeInTheDocument()
      expect(screen.queryByTestId('discovery-hour-panel')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'مسح الفلاتر' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /بحث/ })).not.toBeInTheDocument()
    })

    it('opens 7 day tiles starting with «النهارده» and «بكرة», and searches as soon as a day is picked', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValueOnce(
        makePage([makeCourt({ courtId: 4, courtName: 'ملعب بكرة' })]),
      )
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-day-trigger'))

      const panel = screen.getByTestId('discovery-day-panel')
      const tiles = within(panel).getAllByTestId(/^discovery-day-option-/)
      expect(tiles).toHaveLength(7)
      expect(tiles[0]).toHaveTextContent('النهارده')
      expect(tiles[1]).toHaveTextContent('بكرة')
      expect(screen.getByTestId('discovery-day-trigger')).toHaveAttribute('aria-expanded', 'true')

      await user.click(tiles[1]!)

      expect(mockedSearchPublicCourts).toHaveBeenCalledWith(
        { date: tomorrowValue, times: [], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
      expect(screen.queryByTestId('discovery-day-panel')).not.toBeInTheDocument()
      expect(screen.getByTestId('discovery-day-trigger')).toHaveTextContent('بكرة')
      expect(
        await screen.findByRole('heading', { level: 3, name: 'الملاعب المتاحة في اليوم المختار' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'ملعب بكرة' })).toHaveAttribute(
        'href',
        `/public/testing/courts/4/schedule?date=${tomorrowValue}`,
      )
      expect(screen.queryByText('المواعيد المتاحة')).not.toBeInTheDocument()
    })

    it('opens the calendar from «يوم تاني؟» and searches the picked day', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(makePage([]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-day-trigger'))
      await user.click(screen.getByRole('button', { name: 'يوم تاني؟ افتح النتيجة' }))

      const dialog = screen.getByRole('dialog', { name: 'اختار اليوم' })
      const enabledDays = within(dialog)
        .getAllByRole('button')
        .filter((button) => /^\d+$/.test(button.textContent ?? '') && !button.hasAttribute('disabled'))
      await user.click(enabledDays[enabledDays.length - 1]!)

      expect(mockedSearchPublicCourts).toHaveBeenCalledWith(
        { date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), times: [], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(await screen.findByText('مفيش ملاعب متاحة في اليوم ده حاليًا.')).toBeInTheDocument()
    })
  })

  describe('Hour filter (mini schedule board)', () => {
    it('opens the evening hours first and switches to the morning', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))

      const panel = screen.getByTestId('discovery-hour-panel')
      expect(within(panel).getAllByTestId(/^discovery-time-slot-/)).toHaveLength(12)
      expect(within(panel).getByTestId('discovery-time-slot-20:00')).toHaveTextContent('8:00 م')
      expect(within(panel).queryByTestId('discovery-time-slot-08:00')).not.toBeInTheDocument()
      expect(within(panel).queryByText(/متاح|محجوز/)).not.toBeInTheDocument()

      await user.click(within(panel).getByRole('button', { name: 'الصبح' }))

      expect(within(panel).getByTestId('discovery-time-slot-08:00')).toHaveTextContent('8:00 ص')
      expect(within(panel).queryByTestId('discovery-time-slot-20:00')).not.toBeInTheDocument()
    })

    it('uses today when an hour is picked before a day, and «تم» closes the board', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(makePage([]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-20:00'))

      expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
        { date: todayValue, times: ['20:00'], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
      expect(screen.getByTestId('discovery-day-trigger')).toHaveTextContent('النهارده')
      expect(screen.getByTestId('discovery-time-slot-20:00')).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByTestId('discovery-time-slot-20:00')).toHaveTextContent('مختار')

      await user.click(screen.getByTestId('discovery-hour-panel-done'))

      expect(screen.queryByTestId('discovery-hour-panel')).not.toBeInTheDocument()
      expect(screen.getByTestId('discovery-times-trigger')).toHaveTextContent('8:00 م')
    })

    it('shows the first hour and how many more on the trigger', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(makePage([]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-21:00'))
      await user.click(screen.getByTestId('discovery-time-slot-20:00'))

      const tokens = screen.getByTestId('discovery-times-trigger').querySelectorAll('bdi')
      expect([...tokens].map((token) => token.textContent)).toEqual(['8:00 م', '+1'])
      expect(tokens[0]).toHaveAttribute('dir', 'ltr')
    })

    it('allows up to 5 hours, then disables the rest until one is removed', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(makePage([]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      expect(screen.getByText('اختار لحد 5 مواعيد')).toBeInTheDocument()

      for (const time of ['16:00', '17:00', '18:00', '19:00', '20:00']) {
        await user.click(screen.getByTestId(`discovery-time-slot-${time}`))
      }

      expect(screen.getByText('تم اختيار 5 مواعيد')).toBeInTheDocument()
      expect(screen.getByTestId('discovery-time-slot-21:00')).toBeDisabled()
      expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
        { date: todayValue, times: ['16:00', '17:00', '18:00', '19:00', '20:00'], page: 1 },
        { signal: expect.any(AbortSignal) },
      )

      await user.click(screen.getByTestId('discovery-time-slot-16:00'))
      expect(screen.getByTestId('discovery-time-slot-21:00')).toBeEnabled()
      await user.click(screen.getByTestId('discovery-time-slot-21:00'))

      expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
        { date: todayValue, times: ['17:00', '18:00', '19:00', '20:00', '21:00'], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
    })

    it('keeps the hours when the day changes', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(makePage([]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-20:00'))
      await user.click(screen.getByTestId('discovery-day-trigger'))
      await user.click(screen.getByTestId(`discovery-day-option-${tomorrowValue}`))

      expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
        { date: tomorrowValue, times: ['20:00'], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
      expect(await screen.findByText('مفيش ملاعب متاحة في المواعيد دي حاليًا.')).toBeInTheDocument()
    })
  })

  describe('Results with hours', () => {
    it('shows the Backend matching times as links that carry the day and the time', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockResolvedValue(
        makePage([
          makeCourt({ clubSlug: 'nasr', courtId: 12, courtName: 'ملعب الأبطال', matchingTimes: ['18:00'] }),
        ]),
      )
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-18:00'))
      await user.click(screen.getByTestId('discovery-time-slot-19:00'))
      await user.click(screen.getByTestId('discovery-hour-panel-done'))

      expect(
        await screen.findByRole('heading', { level: 3, name: 'الملاعب المناسبة لمواعيدك' }),
      ).toBeInTheDocument()
      const card = await screen.findByTestId('discovery-court-card')
      expect(within(card).getByText('المواعيد المتاحة')).toBeInTheDocument()
      const timeLinks = within(card).getAllByTestId(/^discovery-matching-time-/)
      expect(timeLinks).toHaveLength(1)
      expect(timeLinks[0]).toHaveTextContent('6:00 م')
      expect(timeLinks[0]).toHaveAccessibleName(/موعد متاح 18:00 .* في ملعب الأبطال/)
      expect(card.querySelectorAll('a a, a button, button a, button button')).toHaveLength(0)

      await user.click(timeLinks[0]!)

      expect(screen.getByText('جدول nasr 12')).toBeInTheDocument()
      expect(screen.getByTestId('schedule-probe-search')).toHaveTextContent(
        `?date=${todayValue}&time=18%3A00`,
      )
    })

    it('keeps the filters on a search failure and repeats the same search on Retry', async () => {
      const user = userEvent.setup()
      mockedListPublicCourts.mockResolvedValueOnce(makePage([makeCourt()]))
      mockedSearchPublicCourts
        .mockRejectedValueOnce(new Error('Search failed'))
        .mockResolvedValueOnce(makePage([makeCourt({ courtId: 3, courtName: 'ملعب بعد المحاولة' })]))
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-18:00'))

      const alert = await screen.findByRole('alert')
      await user.click(within(alert).getByRole('button', { name: 'إعادة المحاولة' }))

      expect(await screen.findByRole('link', { name: 'ملعب بعد المحاولة' })).toBeInTheDocument()
      expect(mockedSearchPublicCourts).toHaveBeenCalledTimes(2)
      expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
        { date: todayValue, times: ['18:00'], page: 1 },
        { signal: expect.any(AbortSignal) },
      )
      expect(screen.getByTestId('discovery-day-trigger')).toHaveTextContent('النهارده')
    })

    it('never lets an older response overwrite newer results', async () => {
      const user = userEvent.setup()
      const requestA = deferred<DiscoveryCourtPage>()
      const requestB = deferred<DiscoveryCourtPage>()
      mockedListPublicCourts.mockResolvedValue(makePage([makeCourt()]))
      mockedSearchPublicCourts.mockImplementation(async ({ times }) =>
        times.join(',') === '18:00' ? requestA.promise : requestB.promise,
      )
      renderList()

      await screen.findByRole('link', { name: 'Testing Main Court' })
      await user.click(screen.getByTestId('discovery-times-trigger'))
      await user.click(screen.getByTestId('discovery-time-slot-18:00'))
      await user.click(screen.getByTestId('discovery-time-slot-19:00'))

      requestB.resolve(makePage([makeCourt({ courtId: 2, courtName: 'نتيجة الطلب الأحدث' })]))
      expect(await screen.findByRole('link', { name: 'نتيجة الطلب الأحدث' })).toBeInTheDocument()

      requestA.resolve(makePage([makeCourt({ courtId: 1, courtName: 'نتيجة الطلب الأقدم' })]))
      await waitFor(() => {
        expect(screen.getByRole('link', { name: 'نتيجة الطلب الأحدث' })).toBeInTheDocument()
      })
      expect(screen.queryByRole('link', { name: 'نتيجة الطلب الأقدم' })).not.toBeInTheDocument()
    })
  })

  it('«مسح الفلاتر» clears the day, the hours and the online switch and shows every Court again', async () => {
    const user = userEvent.setup()
    mockedListPublicCourts.mockResolvedValue(makePage([makeCourt()]))
    mockedSearchPublicCourts.mockResolvedValue(makePage([]))
    renderList()

    await screen.findByRole('link', { name: 'Testing Main Court' })
    await user.click(screen.getByTestId('discovery-online-booking-toggle'))
    await user.click(screen.getByTestId('discovery-times-trigger'))
    await user.click(screen.getByTestId('discovery-time-slot-20:00'))

    expect(mockedSearchPublicCourts).toHaveBeenLastCalledWith(
      { date: todayValue, times: ['20:00'], playerBookingOnly: true, page: 1 },
      { signal: expect.any(AbortSignal) },
    )

    await user.click(screen.getByRole('button', { name: 'مسح الفلاتر' }))

    expect(await screen.findByRole('link', { name: 'Testing Main Court' })).toBeInTheDocument()
    expect(mockedListPublicCourts).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('discovery-day-trigger')).toHaveTextContent('أي يوم')
    expect(screen.getByTestId('discovery-times-trigger')).toHaveTextContent('أي وقت')
    expect(screen.getByTestId('discovery-online-booking-toggle')).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByTestId('discovery-hour-panel')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'مسح الفلاتر' })).not.toBeInTheDocument()
  })
})
