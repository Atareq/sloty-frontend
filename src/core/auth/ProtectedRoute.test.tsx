import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './AuthProvider'
import { fetchCurrentUserProfile } from './authApi'
import { ApiClientError } from '../api/apiClient'
import { clearAuthTokens, getAccessToken, setAccessToken } from './authStorage'
import { createDevAccessToken } from './devAuth'
import type { CurrentUserProfile } from './auth.types'
import { ProtectedRoute } from './ProtectedRoute'

vi.mock('./authApi', () => ({
  fetchCurrentUserProfile: vi.fn(),
}))

vi.mock('../../features/clubs/clubsApi', () => ({
  listClubs: vi.fn().mockResolvedValue([]),
}))

const mockedFetchCurrentUserProfile = vi.mocked(fetchCurrentUserProfile)

const currentUserProfile: CurrentUserProfile = {
  id: 1,
  username: 'staff-user',
  email: 'staff@example.com',
  first_name: 'أحمد',
  last_name: 'علي',
  phone_number: null,
  is_active: true,
  profile_role: 'STAFF',
  account_created_by: null,
}

function renderProtectedRoute() {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route element={<p>صفحة تسجيل الدخول</p>} path="/login" />
          <Route element={<p>الملاعب للاعبين</p>} path="/" />
          <Route
            element={<p>لا يوجد صلاحية تشغيلية</p>}
            path="/no-operational-access"
          />
          <Route
            element={
              <ProtectedRoute>
                <p>محتوى محمي</p>
              </ProtectedRoute>
            }
            path="/private"
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    clearAuthTokens()
    vi.clearAllMocks()
  })

  it('redirects unauthenticated users to login', () => {
    renderProtectedRoute()

    expect(screen.getByText('صفحة تسجيل الدخول')).toBeInTheDocument()
  })

  it('shows a loading state while session hydration is running', () => {
    setAccessToken(createDevAccessToken('STAFF'))
    mockedFetchCurrentUserProfile.mockReturnValueOnce(new Promise(() => {}))

    renderProtectedRoute()

    expect(screen.getByText('جاري تحميل الجلسة...')).toBeInTheDocument()
  })

  it('renders protected content for authenticated users', async () => {
    setAccessToken(createDevAccessToken('STAFF'))
    mockedFetchCurrentUserProfile.mockResolvedValueOnce(currentUserProfile)

    renderProtectedRoute()

    expect(await screen.findByText('محتوى محمي')).toBeInTheDocument()
  })

  it.each([401, 403])(
    'clears tokens and redirects when session hydration returns %s',
    async (status) => {
      setAccessToken(createDevAccessToken('STAFF'))
      mockedFetchCurrentUserProfile.mockRejectedValueOnce(
        new ApiClientError('Unauthorized', status),
      )

      renderProtectedRoute()

      expect(await screen.findByText('صفحة تسجيل الدخول')).toBeInTheDocument()
      expect(screen.queryByText('جاري تحميل الجلسة...')).not.toBeInTheDocument()
      expect(getAccessToken()).toBeNull()
    },
  )

  it('redirects authenticated PLAYER accounts to court discovery (/) without clearing tokens', async () => {
    const validToken = createDevAccessToken('STAFF')
    setAccessToken(validToken)
    mockedFetchCurrentUserProfile.mockResolvedValueOnce({
      ...currentUserProfile,
      profile_role: 'PLAYER',
    })

    renderProtectedRoute()

    expect(await screen.findByText('الملاعب للاعبين')).toBeInTheDocument()
    expect(screen.queryByText('لا يوجد صلاحية تشغيلية')).not.toBeInTheDocument()
    expect(getAccessToken()).toBe(validToken)
  })

  it('redirects authenticated accounts with null role to /no-operational-access without clearing tokens', async () => {
    const validToken = createDevAccessToken('STAFF')
    setAccessToken(validToken)
    mockedFetchCurrentUserProfile.mockResolvedValueOnce({
      ...currentUserProfile,
      profile_role: null,
    })

    renderProtectedRoute()

    expect(await screen.findByText('لا يوجد صلاحية تشغيلية')).toBeInTheDocument()
    expect(screen.queryByText('صفحة تسجيل الدخول')).not.toBeInTheDocument()
    expect(getAccessToken()).toBe(validToken)
  })

  it('shows retry and logout when session hydration fails without clearing tokens', async () => {
    const validToken = createDevAccessToken('STAFF')
    setAccessToken(validToken)
    mockedFetchCurrentUserProfile.mockRejectedValueOnce(
      new ApiClientError('تعذر تحميل بيانات الحساب', 500),
    )

    renderProtectedRoute()

    expect(
      await screen.findByText('تعذر تحميل بيانات الحساب'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تسجيل الخروج' })).toBeInTheDocument()
    expect(screen.queryByText('جاري تحميل الجلسة...')).not.toBeInTheDocument()
    expect(getAccessToken()).toBe(validToken)
  })
})
