const ACCESS_TOKEN_STORAGE_KEY = 'sloty.auth.access_token'
const REFRESH_TOKEN_STORAGE_KEY = 'sloty.auth.refresh_token'
const SESSION_EXPIRED_NOTICE_KEY = 'sloty.auth.session_expired_notice'

const SESSION_EXPIRED_NOTICE =
  'انتهت الجلسة. سجّل دخولك تاني علشان تكمل.'

/**
 * Reads a token from localStorage, migrating a legacy per-tab sessionStorage
 * value once so existing sessions survive the storage change.
 */
function readToken(key: string): string | null {
  const stored = localStorage.getItem(key)
  if (stored) {
    return stored
  }

  const legacy = sessionStorage.getItem(key)
  if (legacy) {
    localStorage.setItem(key, legacy)
    sessionStorage.removeItem(key)
  }

  return legacy
}

/**
 * Reads the current access token.
 *
 * Tokens live in localStorage for every role, so a login survives new tabs
 * (e.g. a court link opened from WhatsApp) and browser restarts. Tokens are
 * stored in one helper so components never talk directly to storage or
 * duplicate token key names.
 */
export function getAccessToken(): string | null {
  return readToken(ACCESS_TOKEN_STORAGE_KEY)
}

/**
 * Reads the optional refresh token.
 */
export function getRefreshToken(): string | null {
  return readToken(REFRESH_TOKEN_STORAGE_KEY)
}

/**
 * Stores the current access token on this device.
 */
export function setAccessToken(token: string): void {
  localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token)
}

/**
 * Stores or clears the optional refresh token.
 */
export function setRefreshToken(token?: string): void {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token)
    return
  }

  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY)
}

/**
 * Clears all frontend auth token state (current and legacy storage).
 */
export function clearAuthTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY)
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY)
}

/**
 * Stores the Arabic session-expired notice for the login screen.
 */
export function markSessionExpiredNotice(): void {
  sessionStorage.setItem(SESSION_EXPIRED_NOTICE_KEY, SESSION_EXPIRED_NOTICE)
}

/**
 * Reads and clears the session-expired notice after redirecting to login.
 */
export function consumeSessionExpiredNotice(): string | null {
  const notice = sessionStorage.getItem(SESSION_EXPIRED_NOTICE_KEY)

  sessionStorage.removeItem(SESSION_EXPIRED_NOTICE_KEY)

  return notice
}

/**
 * Backward-compatible alias for tests and older imports.
 */
export const clearAccessToken = clearAuthTokens
