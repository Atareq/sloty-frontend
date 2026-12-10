import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlayerMenu } from './PlayerMenu'

const logout = vi.fn(async () => undefined)
const authState = {
  currentUser: {
    first_name: '',
    phone_number: '+201001234567',
    player: { full_name: 'كريم', phone_number: '+201001234567' },
  },
  logout,
}
vi.mock('../../core/auth/useAuth', () => ({ useAuth: () => authState }))

function MenuHarness() {
  const [isOpen, setIsOpen] = useState(true)
  return (
    <>
      <button onClick={() => setIsOpen(true)} type="button">
        افتح
      </button>
      <PlayerMenu isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}

function renderMenu(initialPath = '/my-bookings') {
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<MenuHarness />} path="/my-bookings" />
        <Route element={<p>court discovery</p>} path="/" />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PlayerMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the player identity, courts, «طلباتي» and «عن سلوتي» with the current page selected', () => {
    renderMenu()

    const menu = screen.getByRole('dialog', { name: 'قائمة اللاعب' })
    expect(within(menu).getByText('كريم')).toBeInTheDocument()
    expect(within(menu).getByText('+201001234567')).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'الملاعب' })).toHaveAttribute('href', '/')
    expect(within(menu).getByRole('link', { name: 'طلباتي' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(menu).getByRole('link', { name: 'عن سلوتي' })).toHaveAttribute(
      'href',
      '/about/',
    )
  })

  it('has only a round call button in the bottom corner that dials without showing the number', () => {
    renderMenu()

    const menu = screen.getByRole('dialog', { name: 'قائمة اللاعب' })
    const call = within(menu).getByRole('link', { name: 'كلّم خدمة العملاء' })
    expect(call).toHaveAttribute('href', 'tel:+201035740749')
    expect(call).toHaveTextContent('')
    expect(within(menu).queryByText('محتاج مساعدة؟')).not.toBeInTheDocument()
    expect(within(menu).queryByText('+201035740749')).not.toBeInTheDocument()
    // Same bottom row as logout.
    expect(call.parentElement).toContainElement(
      within(menu).getByRole('button', { name: 'تسجيل الخروج' }),
    )
  })

  it('closes from the close button and Escape', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(
      within(screen.getByRole('dialog', { name: 'قائمة اللاعب' })).getAllByRole('button', {
        name: 'إغلاق القائمة',
      })[1],
    )
    expect(screen.queryByRole('dialog', { name: 'قائمة اللاعب' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'افتح' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'قائمة اللاعب' })).not.toBeInTheDocument()
  })

  it('asks before logging out, then logs out and returns to court discovery', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))

    const confirmation = screen.getByRole('dialog', { name: 'تسجيل الخروج؟' })
    expect(
      within(confirmation).getByText('هتخرج من حسابك. تقدر تدخل تاني برقمك وكلمة المرور.'),
    ).toBeInTheDocument()
    expect(logout).not.toHaveBeenCalled()

    await user.click(within(confirmation).getByRole('button', { name: 'تسجيل الخروج' }))

    expect(logout).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('court discovery')).toBeInTheDocument()
  })

  it('keeps the session when the player cancels the logout', async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
    await user.click(screen.getByRole('button', { name: 'رجوع' }))

    expect(logout).not.toHaveBeenCalled()
    expect(screen.queryByText('court discovery')).not.toBeInTheDocument()
  })
})
