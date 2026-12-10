import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '../../../core/api/apiClient'
import { registerPlayer } from '../../../core/auth/authApi'
import { SignupPage } from './SignupPage'

vi.mock('../../../core/auth/authApi', () => ({
  registerPlayer: vi.fn(),
}))

const login = vi.fn()
vi.mock('../../../core/auth/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: false, isLoadingSession: false, login }),
}))

const mockedRegister = vi.mocked(registerPlayer)
const RETURN_TO = '/public/al-nasr/courts/3/schedule?date=2026-12-11&time=21:00&book=1'

function renderSignup() {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/signup', state: { returnTo: RETURN_TO } }]}>
      <Routes>
        <Route element={<SignupPage />} path="/signup" />
        <Route element={<p>جدول الملعب</p>} path="/public/:clubSlug/courts/:courtId/schedule" />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, password = '123456') {
  await user.type(screen.getByLabelText('اسمك'), 'كريم حسن')
  await user.type(screen.getByLabelText('رقم الموبايل'), '01001234567')
  await user.type(screen.getByLabelText('كلمة المرور'), password)
}

describe('SignupPage', () => {
  beforeEach(() => {
    mockedRegister.mockReset()
    login.mockReset()
  })

  it('shows where the player returns after sign-up', () => {
    renderSignup()

    expect(screen.getByText(/بعد ما تعمل الحساب هنرجعك لميعادك/)).toBeInTheDocument()
    expect(screen.getByText(/9:00 م/)).toBeInTheDocument()
  })

  it('explains each invalid field before calling the backend', async () => {
    const user = userEvent.setup()
    renderSignup()

    await user.click(screen.getByRole('button', { name: 'اعمل الحساب' }))

    expect(screen.getByText('اكتب اسمك عشان يظهر في الحجز')).toBeInTheDocument()
    expect(screen.getByText('رقم الموبايل مطلوب')).toBeInTheDocument()
    expect(
      screen.getByText('كلمة المرور قصيرة. اكتب 6 حروف أو أرقام على الأقل'),
    ).toBeInTheDocument()
    expect(mockedRegister).not.toHaveBeenCalled()
  })

  it('registers, logs in and returns to the tapped slot', async () => {
    const user = userEvent.setup()
    mockedRegister.mockResolvedValueOnce({ access: 'a', refresh: 'r' })
    renderSignup()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'اعمل الحساب' }))

    await waitFor(() => expect(screen.getByText('جدول الملعب')).toBeInTheDocument())
    expect(mockedRegister).toHaveBeenCalledWith({
      phone_number: '+201001234567',
      password: '123456',
      full_name: 'كريم حسن',
    })
    expect(login).toHaveBeenCalledWith('a', 'r')
  })

  it('tells the player to log in when the phone already has an account', async () => {
    const user = userEvent.setup()
    mockedRegister.mockRejectedValueOnce(
      new ApiClientError('exists', 409, { code: 'PHONE_ALREADY_REGISTERED' }),
    )
    renderSignup()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'اعمل الحساب' }))

    expect(
      await screen.findByText(/الرقم ده عليه حساب بالفعل. سجّل دخول بيه/),
    ).toBeInTheDocument()
  })
})
