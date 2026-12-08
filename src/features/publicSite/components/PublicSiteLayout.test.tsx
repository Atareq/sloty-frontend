import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PublicSiteLayout } from './PublicSiteLayout'

const authState = {
  isPlayer: false,
  currentUser: null as null | Record<string, unknown>,
  logout: vi.fn(async () => undefined),
}
vi.mock('../../../core/auth/useAuth', () => ({
  useAuth: () => authState,
  useOptionalAuth: () => authState,
}))

function renderLayout() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <PublicSiteLayout title="سلوتي">
        <p>محتوى</p>
      </PublicSiteLayout>
    </MemoryRouter>,
  )
}

describe('PublicSiteLayout header', () => {
  beforeEach(() => {
    Object.assign(authState, { isPlayer: false, currentUser: null })
  })

  it('shows the login link and no burger for signed-out visitors', () => {
    renderLayout()

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'فتح القائمة' })).not.toBeInTheDocument()
  })

  it('replaces the login link with the player burger menu for a logged-in player', async () => {
    Object.assign(authState, {
      isPlayer: true,
      currentUser: { player: { full_name: 'كريم', phone_number: '+201001234567' } },
    })
    const user = userEvent.setup()
    renderLayout()

    const header = screen.getByRole('banner')
    expect(within(header).queryByRole('link', { name: 'تسجيل الدخول' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'فتح القائمة' }))

    const menu = screen.getByRole('dialog', { name: 'قائمة اللاعب' })
    expect(within(menu).getByRole('link', { name: 'طلباتي' })).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: 'تسجيل الخروج' })).toBeInTheDocument()
  })
})
