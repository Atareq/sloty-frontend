import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listPublicCourts } from '../../publicDiscovery/publicDiscoveryApi'
import { AboutPage } from '../AboutPage/AboutPage'
import { PublicHomePage } from './PublicHomePage'

vi.mock('../../publicDiscovery/publicDiscoveryApi', () => ({
  listPublicCourts: vi.fn(),
  searchPublicCourts: vi.fn(),
}))

const mockedListPublicCourts = vi.mocked(listPublicCourts)

function renderPublicSite(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<PublicHomePage />} path="/" />
        <Route element={<AboutPage />} path="/about" />
        <Route element={<p>صفحة تسجيل الدخول</p>} path="/login" />
        <Route
          element={<p>جدول الملعب العام</p>}
          path="/public/:clubSlug/courts/:courtId/schedule"
        />
      </Routes>
    </MemoryRouter>,
  )
}

function precedes(first: Element, second: Element): boolean {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)
}

describe('PublicHomePage (public discovery)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListPublicCourts.mockResolvedValue({
      courts: [
        {
          key: 'testing:1',
          courtId: 1,
          courtName: 'Testing Main Court',
          clubSlug: 'testing',
          clubName: 'Testing Club',
          addressLabel: 'شارع عباس العقاد، القاهرة',
          imageUrl: null,
          matchingTimes: [],
          acceptsPlayerBooking: false,
        },
      ],
      totalCount: 1,
      hasNextPage: false,
    })
  })

  it('renders one H1 with the Sloty identity before the Courts', async () => {
    renderPublicSite()

    const h1 = screen.getByRole('heading', { level: 1, name: 'سلوتي لحجز ملاعب كرة القدم' })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    const intro = screen.getByText(/^سلوتي \(Sloty\) منصة مصرية لحجز وإدارة الملاعب/)
    const courtsHeading = screen.getByRole('heading', {
      level: 2,
      name: 'ملاعب كرة القدم',
    })
    const courtLink = await screen.findByRole('link', { name: 'Testing Main Court' })
    const aboutLink = screen.getByRole('link', { name: 'عن سلوتي' })

    expect(precedes(h1, intro)).toBe(true)
    expect(precedes(intro, aboutLink)).toBe(true)
    expect(precedes(aboutLink, courtsHeading)).toBe(true)
    expect(precedes(courtsHeading, courtLink)).toBe(true)
  })

  it('loads real Courts from the public discovery API', async () => {
    renderPublicSite()

    expect(await screen.findByRole('link', { name: 'Testing Main Court' })).toHaveAttribute(
      'href',
      '/public/testing/courts/1/schedule',
    )
    expect(mockedListPublicCourts).toHaveBeenCalledWith(
      { page: 1 },
      { signal: expect.any(AbortSignal) },
    )
  })

  it('takes a visitor from a Court card to its existing public schedule', async () => {
    const user = userEvent.setup()
    renderPublicSite()

    await user.click(await screen.findByRole('link', { name: 'Testing Main Court' }))

    expect(screen.getByText('جدول الملعب العام')).toBeInTheDocument()
  })

  it('keeps the identity short and does not promise player self-booking', () => {
    renderPublicSite()

    const text = document.body.textContent ?? ''
    for (const term of ['Sloty', 'سلوتي', 'ملاعب كرة القدم', 'مواعيد الملاعب المتاحة']) {
      expect(text).toContain(term)
    }
    expect(text).not.toContain('احجز بنفسك')
    expect(screen.queryByRole('heading', { name: 'نظام متكامل لأصحاب الملاعب وفريق العمل' }))
      .not.toBeInTheDocument()
  })

  it('links to the About page with a canonical path', async () => {
    const user = userEvent.setup()
    renderPublicSite()

    const aboutLinks = screen.getAllByRole('link', { name: 'عن سلوتي' })
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute('href', '/about/')
    }

    await user.click(aboutLinks[0])
    expect(screen.getByRole('heading', { level: 1, name: 'عن سلوتي' })).toBeInTheDocument()
  })

  it('offers staff login as a nofollow link', async () => {
    const user = userEvent.setup()
    renderPublicSite()

    const headerLogin = within(screen.getByRole('banner')).getByRole('link', {
      name: 'تسجيل الدخول',
    })
    expect(headerLogin).toHaveAttribute('href', '/login')
    expect(headerLogin).toHaveAttribute('rel', 'nofollow')

    await user.click(headerLogin)
    expect(screen.getByText('صفحة تسجيل الدخول')).toBeInTheDocument()
  })

  it('ends with the Courts: no footer and no closing About card', async () => {
    renderPublicSite()

    await screen.findByRole('link', { name: 'Testing Main Court' })
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'تعرّف على سلوتي' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'عن سلوتي' })).toHaveLength(1)
  })

  it('has no staff login card in the page content; staff login stays in the header only', () => {
    renderPublicSite()

    const main = screen.getByRole('main')
    expect(screen.queryByText('تعمل في ملعب يستخدم سلوتي؟')).not.toBeInTheDocument()
    expect(
      screen.queryByText('سجّل الدخول لمتابعة جدول الملعب وإدارة الحجوزات والمدفوعات.'),
    ).not.toBeInTheDocument()
    expect(
      within(main).queryByRole('link', { name: /تسجيل الدخول/ }),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: 'تسجيل الدخول' }),
    ).toHaveAttribute('href', '/login')
  })
})
