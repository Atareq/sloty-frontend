import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from './authStorage'

describe('authStorage (device-wide login)', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('stores tokens in localStorage so a new tab keeps the login', () => {
    setAccessToken('access-1')
    setRefreshToken('refresh-1')

    expect(localStorage.getItem('sloty.auth.access_token')).toBe('access-1')
    expect(localStorage.getItem('sloty.auth.refresh_token')).toBe('refresh-1')
    expect(getAccessToken()).toBe('access-1')
    expect(getRefreshToken()).toBe('refresh-1')
  })

  it('migrates a legacy per-tab session token once', () => {
    sessionStorage.setItem('sloty.auth.access_token', 'legacy-access')

    expect(getAccessToken()).toBe('legacy-access')
    expect(localStorage.getItem('sloty.auth.access_token')).toBe('legacy-access')
    expect(sessionStorage.getItem('sloty.auth.access_token')).toBeNull()
  })

  it('clears current and legacy tokens on logout', () => {
    setAccessToken('a')
    sessionStorage.setItem('sloty.auth.refresh_token', 'legacy')

    clearAuthTokens()

    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })
})
