import { useContext } from 'react'
import { AuthContext } from './authContext'
import type { AuthContextValue } from './auth.types'

/**
 * Reads frontend auth state from `AuthProvider`.
 *
 * Components should use this hook instead of decoding JWTs directly.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}

/**
 * Like `useAuth()`, but returns `null` instead of throwing when there is no
 * `AuthProvider`.
 *
 * Only for public, indexable pages that are also rendered at build time
 * without providers (SEO prerender of `/` and `/about/`). There they show the
 * signed-out view; in the browser they adapt to the signed-in player.
 */
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext)
}
