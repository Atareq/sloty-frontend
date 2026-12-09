import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LogOut, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  canViewOwnSettlements,
  type AuthRole,
} from '../../core/auth/auth.types'
import { useAuth } from '../../core/auth/useAuth'
import { useBackendBuildInfo } from '../../core/system/useBackendBuildInfo'
import { LogoutConfirmationSheet } from '../../features/auth/LogoutConfirmationSheet/LogoutConfirmationSheet'
import { ChangePasswordSheet } from '../../features/settings/components/ChangePasswordSheet/ChangePasswordSheet'
import { PlayerRequestsCountProvider } from '../../features/playerRequests/PlayerRequestsCountProvider'
import { usePlayerRequestsCount } from '../../features/playerRequests/playerRequestsCountContext'
import { OfflineSyncProvider } from '../../offline/sync/OfflineSyncProvider'
import { useOfflineSync } from '../../offline/sync/offlineSyncContext'
import { PwaExperience } from '../../pwa/PwaExperience'
import {
  isPwaPromptBlockedRoute,
  useHasActiveModalTask,
} from '../../pwa/pwaReloadSafety'
import {
  useAppOverlayRegistration,
  useHasActiveAppSheet,
} from '../../shared/components/AppSheet/appSheetOverlay'
import { AppButton } from '../../shared/components/AppButton/AppButton'
import { AdminBuildInfoFooter } from '../../shared/components/BuildInfo/BuildInfo'
import { CallCenterIconLink } from '../../shared/components/CallCenterLink/CallCenterIconLink'
import { NewBookingFAB } from '../../shared/components/NewBookingFAB/NewBookingFAB'
import { PageHeader } from '../../shared/components/PageHeader/PageHeader'
import { PageHeaderActionContext } from '../../shared/components/PageHeader/pageHeaderActionContext'
import { AppSuccessNotice } from '../../shared/components/AppSuccessNotice/AppSuccessNotice'
import { roleCopy } from '../../shared/copy/appCopy'
import { appRoutes } from '../../shared/navigation/appRoutes'
import { getAuthenticatedUserDisplayName } from '../../shared/utils/displayNames'
import { getNavigationItemsForRole, getPageHeaderMeta, type NavigationItem } from '../../shared/navigation/navigation.config'
import { RouteScrollReset } from '../RouteScrollReset'
import { AppViewModeContext, type ViewMode } from './AppShell.viewMode'

const viewModeStorageKey = 'sloty:view-mode'

function isNavigationItemActive(pathname: string, itemPath: string): boolean {
  if (pathname === itemPath) {
    return true
  }

  if (itemPath === '/schedule') {
    return false
  }

  return pathname.startsWith(`${itemPath}/`)
}

function canShowNavigationItem(
  item: NavigationItem,
  role: AuthRole | null,
  selectedClubSlug: string | null,
): boolean {
  if (item.path === '/settlements') {
    return canViewOwnSettlements(role)
  }

  // A platform admin without a club has no player requests.
  if (item.path === appRoutes.playerRequests) {
    return Boolean(selectedClubSlug)
  }

  return true
}

function NavCountBadge({ count }: { count: number }) {
  if (count <= 0) {
    return null
  }

  return (
    <span className="ms-auto inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--sloty-hold)] px-1.5 py-0.5 text-xs font-black leading-4 text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

function getFlashMessage(locationState: unknown): string | null {
  if (
    locationState &&
    typeof locationState === 'object' &&
    'flashMessage' in locationState
  ) {
    const flashMessage = locationState.flashMessage

    return typeof flashMessage === 'string' ? flashMessage : null
  }

  return null
}

function getStoredViewMode(): ViewMode {
  if (typeof window === 'undefined') {
    return 'mobile'
  }

  const storedViewMode = window.localStorage.getItem(viewModeStorageKey)

  if (storedViewMode === 'desktop') {
    return 'desktop'
  }

  if (storedViewMode !== null && storedViewMode !== 'mobile') {
    window.localStorage.setItem(viewModeStorageKey, 'mobile')
  }

  return 'mobile'
}

function OfflineFreshnessNotice() {
  const { connectivity, freshness } = useOfflineSync()
  const isOfflineLike =
    connectivity.browserNetwork === 'offline' ||
    connectivity.backendReachability === 'unreachable'

  if (
    !isOfflineLike ||
    freshness.isLoading ||
    !freshness.warningText ||
    freshness.level === 'fresh' ||
    freshness.level === 'unknown'
  ) {
    return null
  }

  return (
    <div
      className={[
        'mb-4 rounded-2xl border px-4 py-3 text-sm font-bold leading-6',
        freshness.level === 'creation_restricted'
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-amber-200 bg-amber-50 text-amber-900',
      ].join(' ')}
      role="status"
    >
      {freshness.warningText.split('\n').map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}

/**
 * Role-aware application shell for authenticated Sloty pages.
 *
 * AppShell owns the authenticated chrome: one unified header, the mobile
 * drawer/account menu, desktop navigation, and global mobile booking action.
 */
export function AppShell() {
  const { selectedClubSlug } = useAuth()

  return (
    <OfflineSyncProvider>
      <PlayerRequestsCountProvider clubSlug={selectedClubSlug}>
        <AppShellInner />
      </PlayerRequestsCountProvider>
    </OfflineSyncProvider>
  )
}

function AppShellInner() {
  const {
    accessibleClubs,
    accessibleCourts,
    claims,
    clearSelectedClub,
    currentUser,
    logout,
    role,
    selectedClubSlug,
    selectedCourtId,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] =
    useState(false)
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>(getStoredViewMode)
  const [pageHeaderAction, setPageHeaderAction] = useState<ReactNode>(null)
  const hasActiveAppSheet = useHasActiveAppSheet()
  const { count: playerRequestsCount } = usePlayerRequestsCount()
  const hasActiveModalTask = useHasActiveModalTask()
  const pageHeaderMeta = getPageHeaderMeta(
    location.pathname,
    role,
  )
  const shouldUseDesktopNav = viewMode === 'desktop'
  const shouldShowMobileMenu = !shouldUseDesktopNav
  const desktopItems = useMemo(
    () =>
      role
        ? getNavigationItemsForRole(
            role,
            { primaryOnly: true },
          ).filter((item) =>
            canShowNavigationItem(item, role, selectedClubSlug),
          )
        : [],
    [role, selectedClubSlug],
  )
  const displayName = getAuthenticatedUserDisplayName(
    currentUser,
    claims?.name,
  )
  const selectedClub = accessibleClubs?.find((c) => c.slug === selectedClubSlug)
  const selectedClubName = selectedClub?.name ?? null
  const selectedCourt = accessibleCourts?.find((c) => c.id === selectedCourtId)
  const selectedCourtName = selectedCourt?.name ?? null
  const roleLabel = role ? roleCopy[role] : null
  const identityContext =
    role === 'STAFF' && selectedCourtName
      ? selectedCourtName
      : selectedClubName
  const canChangeClub = (accessibleClubs?.length ?? 0) > 1
  const flashMessage = getFlashMessage(location.state)
  const isDrawerAllowed = shouldShowMobileMenu
  const isAdmin = role === 'ADMIN'
  const { backendBuildInfo, isLoaded: isBackendBuildInfoLoaded } =
    useBackendBuildInfo(isAdmin)
  const isBookingRoute = ['/dashboard', '/bookings'].includes(
    location.pathname,
  )
  const canCreateBooking = role === 'OWNER' || role === 'STAFF'
  const shouldShowBookingFab =
    isBookingRoute &&
    canCreateBooking &&
    !shouldUseDesktopNav &&
    !isMenuOpen &&
    !isLogoutConfirmationOpen &&
    !isChangePasswordOpen &&
    !hasActiveAppSheet
  const shouldBlockPwaPrompts =
    isMenuOpen ||
    isLogoutConfirmationOpen ||
    isChangePasswordOpen ||
    hasActiveAppSheet ||
    hasActiveModalTask ||
    isPwaPromptBlockedRoute(location.pathname)
  const isHomeRoute = location.pathname === appRoutes.home
  const shouldShowHomeButton =
    !isHomeRoute &&
    (role === 'OWNER' || role === 'STAFF' || role === 'ADMIN')
  const requestCloseMenu = useAppOverlayRegistration(isMenuOpen, () => {
    setIsMenuOpen(false)
  })

  const clearFlashMessage = useCallback((): void => {
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: null,
    })
  }, [location.hash, location.pathname, location.search, navigate])

  function handleOpenMenu(): void {
    if (!isDrawerAllowed) {
      return
    }

    setIsMenuOpen(true)
  }

  function handleChangePasswordRequest(): void {
    setIsMenuOpen(false)
    setIsChangePasswordOpen(true)
  }

  function handleLogoutRequest(): void {
    setIsMenuOpen(false)
    setIsLogoutConfirmationOpen(true)
  }

  async function handleLogoutConfirm(): Promise<void> {
    setIsLoggingOut(true)
    await logout()
    navigate('/login')
  }

  function handleChangeClub(): void {
    setIsMenuOpen(false)
    clearSelectedClub()
    navigate('/select-club')
  }

  function handleSetViewMode(nextViewMode: ViewMode): void {
    window.localStorage.setItem(viewModeStorageKey, nextViewMode)
    setIsMenuOpen(false)
    setViewMode(nextViewMode)
  }

  useEffect(() => {
    if (!isMenuOpen) {
      return
    }

    function handleEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestCloseMenu()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isMenuOpen, requestCloseMenu])

  return (
    <div
      aria-label="هيكل تطبيق سلوتي"
      className="min-h-svh bg-[var(--sloty-bg)] text-[var(--sloty-text-primary)]"
      data-view-mode={viewMode}
    >
      <aside
        className={[
          'fixed bottom-0 right-0 top-0 z-40 w-72 flex-col border-l border-[var(--sloty-border)] bg-[var(--sloty-surface)] px-4 py-5 shadow-[var(--sloty-shadow)]',
          shouldUseDesktopNav ? 'flex' : 'hidden',
        ].join(' ')}
        hidden={!shouldUseDesktopNav}
      >
        <div className="sloty-green-surface rounded-3xl p-4 text-white">
          <p className="text-base font-bold leading-6">{displayName}</p>
          {identityContext ? (
            <p className="mt-1 text-xs font-medium leading-5 text-white/78">
              {identityContext}
            </p>
          ) : null}
          {roleLabel ? (
            <p className="mt-1 text-xs font-medium leading-5 text-white/78">
              {roleLabel}
            </p>
          ) : null}
        </div>

        <nav
          aria-label="تنقل التطبيق"
          className="mt-5 flex flex-1 flex-col gap-1"
        >
          {desktopItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-semibold transition',
                    isActive || isNavigationItemActive(location.pathname, item.path)
                      ? 'bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                      : 'text-[var(--sloty-text-muted)] hover:bg-[var(--sloty-bg)] hover:text-[var(--sloty-text-primary)]',
                  ].join(' ')
                }
                key={item.path}
                to={item.path}
              >
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                {item.label}
                {item.path === appRoutes.playerRequests ? (
                  <NavCountBadge count={playerRequestsCount} />
                ) : null}
              </NavLink>
            )
          })}
        </nav>

        {shouldUseDesktopNav ? (
          <section className="border-t border-[var(--sloty-border)] pt-4">
            {role === 'STAFF' ? (
              <div className="mb-4 space-y-2">
                <h2 className="px-1 text-xs font-black text-[var(--sloty-text-muted)]">
                  الأمان والحساب
                </h2>
                <div className="rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] p-3 space-y-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--sloty-text-primary)]">
                      تغيير كلمة المرور
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--sloty-text-muted)]">
                      غيّر كلمة مرور حسابك للحفاظ على أمانه.
                    </p>
                  </div>
                  <AppButton
                    fullWidth
                    onClick={handleChangePasswordRequest}
                    variant="secondary"
                  >
                    تغيير كلمة المرور
                  </AppButton>
                </div>
              </div>
            ) : null}
            <p className="px-1 text-xs font-black text-[var(--sloty-text-muted)]">
              العرض
            </p>
            <button
              className="mt-2 min-h-11 w-full rounded-xl px-3 py-2 text-right text-sm font-bold text-[var(--sloty-primary-dark)] transition hover:bg-[var(--sloty-bg)]"
              onClick={() => handleSetViewMode('mobile')}
              type="button"
            >
              عرض الهاتف
            </button>
            <div className="mt-3 flex items-center gap-2">
              <button
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--sloty-danger)]/20 bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-black text-[var(--sloty-danger)] transition hover:border-[var(--sloty-danger)]/35 hover:bg-[var(--sloty-danger-soft)]/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sloty-danger)]"
                onClick={handleLogoutRequest}
                type="button"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span>تسجيل الخروج</span>
              </button>
              <CallCenterIconLink />
            </div>
            {isAdmin ? (
              <AdminBuildInfoFooter
                backendBuildInfo={backendBuildInfo}
                showApiUnavailable={isBackendBuildInfoLoaded}
              />
            ) : null}
          </section>
        ) : null}
      </aside>

      <PageHeaderActionContext.Provider value={setPageHeaderAction}>
        <div
          className={[
            shouldUseDesktopNav ? 'pr-72' : '',
            'transition-[padding]',
          ].join(' ')}
        >
          <RouteScrollReset />
          <PageHeader
            clubName={selectedClubName}
            endAction={pageHeaderAction ?? undefined}
            menuBadgeCount={playerRequestsCount}
            onHomeClick={() => {
              navigate(appRoutes.home)
            }}
            onMenuClick={handleOpenMenu}
            resetKey={location.pathname}
            showHomeButton={shouldShowHomeButton}
            showMenuButton={isDrawerAllowed}
            subtitle={pageHeaderMeta.subtitle}
            title={pageHeaderMeta.title}
          />

          <main
            className={[
              'min-h-svh px-4 pt-5 sm:px-6 lg:pl-8 lg:pb-8 lg:pt-8',
              isBookingRoute && canCreateBooking ? 'pb-24' : 'pb-8',
              shouldUseDesktopNav ? 'pr-4 sm:pr-6' : 'lg:pr-8',
            ].join(' ')}
          >
            <div className="mx-auto w-full max-w-7xl">
              {flashMessage ? (
                <AppSuccessNotice
                  message={flashMessage}
                  onDismiss={clearFlashMessage}
                />
              ) : null}
              <OfflineFreshnessNotice />
              <AppViewModeContext.Provider value={viewMode}>
                <Outlet />
              </AppViewModeContext.Provider>
            </div>
          </main>
        </div>
      </PageHeaderActionContext.Provider>

      {isMenuOpen && isDrawerAllowed ? (
        <div
          aria-label="قائمة التنقل"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/45"
          role="dialog"
        >
          <button
            aria-label="إغلاق القائمة"
            className="absolute inset-0 h-full w-full cursor-default"
            onClick={requestCloseMenu}
            type="button"
          />
          <aside className="absolute bottom-3 right-3 top-3 flex w-[min(86vw,332px)] flex-col overflow-y-auto rounded-l-[2rem] rounded-r-3xl border border-white/70 bg-[var(--sloty-surface)] p-4 shadow-2xl">
            <div className="sloty-green-surface flex items-start justify-between gap-3 rounded-3xl p-4 text-white shadow-sm">
              <div className="min-w-0">
                <p className="text-base font-black leading-6 text-white">
                  {displayName}
                </p>
                {identityContext ? (
                  <p className="mt-1 text-xs font-bold leading-5 text-white/80">
                    {identityContext}
                  </p>
                ) : null}
                {roleLabel ? (
                  <p className="mt-0.5 text-xs font-bold leading-5 text-white/80">
                    {roleLabel}
                  </p>
                ) : null}
              </div>
              <button
                aria-label="إغلاق القائمة"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/14 text-white transition hover:bg-white/22"
                onClick={requestCloseMenu}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <nav
              aria-label="تنقل التطبيق"
              className="flex flex-1 flex-col gap-1 py-5"
            >
              {desktopItems.map((item) => {
                const Icon = item.icon
                const isActive = isNavigationItemActive(
                  location.pathname,
                  item.path,
                )

                return (
                  <NavLink
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-[15px] font-semibold transition',
                      isActive
                        ? 'bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                        : 'text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-bg)]',
                    ].join(' ')}
                    key={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    to={item.path}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                    {item.label}
                    {item.path === appRoutes.playerRequests ? (
                      <NavCountBadge count={playerRequestsCount} />
                    ) : null}
                  </NavLink>
                )
              })}
            </nav>

            {role === 'STAFF' ? (
              <section className="mb-4 space-y-2 border-t border-[var(--sloty-border)] pt-4">
                <h2 className="px-1 text-xs font-black text-[var(--sloty-text-muted)]">
                  الأمان والحساب
                </h2>
                <div className="rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] p-3 space-y-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--sloty-text-primary)]">
                      تغيير كلمة المرور
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--sloty-text-muted)]">
                      غيّر كلمة مرور حسابك للحفاظ على أمانه.
                    </p>
                  </div>
                  <AppButton
                    fullWidth
                    onClick={handleChangePasswordRequest}
                    variant="secondary"
                  >
                    تغيير كلمة المرور
                  </AppButton>
                </div>
              </section>
            ) : null}

            <section className="mt-auto space-y-2 rounded-3xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] p-3">
              {canChangeClub ? (
                <button
                  className="min-h-11 w-full rounded-xl px-3 py-2 text-right text-[15px] font-semibold text-[var(--sloty-text-primary)] transition hover:bg-[var(--sloty-bg)]"
                  onClick={handleChangeClub}
                  type="button"
                >
                  تغيير النادي
                </button>
              ) : null}
              <div className="flex items-center gap-2">
                <button
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--sloty-danger)]/20 bg-[var(--sloty-danger-soft)] px-3 py-2 text-[15px] font-black text-[var(--sloty-danger)] transition hover:border-[var(--sloty-danger)]/35 hover:bg-[var(--sloty-danger-soft)]/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sloty-danger)]"
                  onClick={handleLogoutRequest}
                  type="button"
                >
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </button>
                {/* Call center next to logout: dials, never shows the number. */}
                <CallCenterIconLink />
              </div>
              {isAdmin ? (
                <AdminBuildInfoFooter
                  backendBuildInfo={backendBuildInfo}
                  showApiUnavailable={isBackendBuildInfoLoaded}
                />
              ) : null}
            </section>
          </aside>
        </div>
      ) : null}

      {shouldShowBookingFab ? (
        <NewBookingFAB
          onClick={() => {
            navigate(appRoutes.home, {
              state: { beginAtDayChoice: true },
            })
          }}
        />
      ) : null}

      <PwaExperience isInteractionBlocked={shouldBlockPwaPrompts} />

      <LogoutConfirmationSheet
        isOpen={isLogoutConfirmationOpen}
        isSubmitting={isLoggingOut}
        onCancel={() => setIsLogoutConfirmationOpen(false)}
        onConfirm={() => {
          void handleLogoutConfirm()
        }}
      />

      <ChangePasswordSheet
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  )
}
