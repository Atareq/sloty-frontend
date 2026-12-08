import { AuthLandingRedirect } from '../core/auth/AuthLandingRedirect'
import { useAuth } from '../core/auth/useAuth'
import { PublicHomePage } from '../features/publicSite/PublicHomePage/PublicHomePage'
import { isRunningStandalone } from '../pwa/pwaInstall'

/**
 * Element for `/`.
 *
 * Visitors without a session in a normal browser tab (including search
 * crawlers) get the public homepage. Everyone else keeps the existing
 * role-aware `AuthLandingRedirect`: signed-in users, session hydration and
 * session errors, and installed-PWA launches (`start_url: '/'`), which still
 * go straight to `/login` when signed out.
 *
 * Logged-in players (profile_role PLAYER) are customers, not staff: they always
 * get the public homepage (court discovery), never the staff landing.
 */
export function HomeRoute() {
  const { isAuthenticated, isLoadingSession, isPlayer } = useAuth()

  if (isPlayer) {
    return <PublicHomePage />
  }

  if (!isAuthenticated && !isLoadingSession && !isRunningStandalone()) {
    return <PublicHomePage />
  }

  return <AuthLandingRedirect />
}
