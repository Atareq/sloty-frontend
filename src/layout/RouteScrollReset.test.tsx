import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteScrollReset } from './RouteScrollReset'

function NavigationHarness() {
  const navigate = useNavigate()

  return (
    <>
      <RouteScrollReset />
      <button onClick={() => navigate('/settings')} type="button">
        الإعدادات
      </button>
      <button onClick={() => navigate('/bookings?search=ahmed')} type="button">
        بحث
      </button>
      <button onClick={() => navigate('/bookings#needs-action')} type="button">
        قسم
      </button>
      <button onClick={() => navigate(-1)} type="button">
        رجوع
      </button>
      <div id="needs-action">محتاجين إجراء</div>
    </>
  )
}

describe('RouteScrollReset', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('resets window scroll on pathname changes and preserves hash targets', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route element={<NavigationHarness />} path="*" />
        </Routes>
      </MemoryRouter>,
    )

    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    vi.mocked(window.scrollTo).mockClear()

    await user.click(screen.getByRole('button', { name: 'بحث' }))
    expect(window.scrollTo).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'الإعدادات' }))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    vi.mocked(window.scrollTo).mockClear()

    await user.click(screen.getByRole('button', { name: 'قسم' }))
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('returns to the saved scroll position when going back (Rule 4)', async () => {
    const user = userEvent.setup()
    window.requestAnimationFrame = ((callback: FrameRequestCallback) =>
      window.setTimeout(() => callback(0), 0)) as typeof window.requestAnimationFrame
    window.cancelAnimationFrame = ((id: number) =>
      window.clearTimeout(id)) as typeof window.cancelAnimationFrame

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route element={<NavigationHarness />} path="*" />
        </Routes>
      </MemoryRouter>,
    )

    // The user scrolls down the bookings list.
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 640 })
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
      await new Promise((resolve) => window.setTimeout(resolve, 5))
    })

    await user.click(screen.getByRole('button', { name: 'الإعدادات' }))
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0)

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    vi.mocked(window.scrollTo).mockClear()
    await user.click(screen.getByRole('button', { name: 'رجوع' }))

    expect(window.scrollTo).toHaveBeenCalledWith(0, 640)
  })
})
