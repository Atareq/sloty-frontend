import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { buildPlayerReturnState } from './playerReturnTo'
import { useAuth } from './useAuth'

/**
 * Guards player-only pages (e.g. «طلباتي»). Guests log in and come back here;
 * staff/owner/admin go to their own landing.
 */
export function PlayerRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoadingSession, isPlayer } = useAuth()
  const location = useLocation()

  if (isLoadingSession) {
    return <p className="p-4 text-sm font-semibold">جاري تحميل الجلسة...</p>
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        replace
        state={buildPlayerReturnState(`${location.pathname}${location.search}`)}
        to="/login"
      />
    )
  }

  if (!isPlayer) {
    return <Navigate replace to="/" />
  }

  return <>{children}</>
}
