import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { ClipboardList, Home, Info, LogOut, Phone, X } from 'lucide-react'
import { useAuth } from '../../core/auth/useAuth'
import { LogoutConfirmationSheet } from '../../features/auth/LogoutConfirmationSheet/LogoutConfirmationSheet'
import { useAppOverlayRegistration } from '../../shared/components/AppSheet/appSheetOverlay'
import { slotyCallCenter } from '../../shared/config/contact'
import { playerMenuCopy as copy } from '../../shared/copy/appCopy'

const playerMenuItems = [
  { path: '/', label: copy.courts, icon: Home, end: true },
  { path: '/my-bookings', label: copy.myBookings, icon: ClipboardList, end: false },
  { path: '/about/', label: copy.about, icon: Info, end: false },
] as const

export interface PlayerMenuProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * Burger menu for a logged-in player (profile_role `PLAYER`).
 *
 * Players never enter `AppShell`, so their public pages (court discovery,
 * Public Schedule, «طلباتي») open this drawer from the shared `PageHeader`
 * burger (`showMenuButton` + `onMenuClick`). It mirrors the AppShell mobile
 * drawer: green identity card, navigation (الملاعب, طلباتي, عن سلوتي), and a
 * bottom row with logout (confirmed, DESIGN.md Rule 7) and a round call
 * button in the corner that dials the call center.
 *
 * Render it only for players: it reads `useAuth()`, which needs `AuthProvider`.
 */
export function PlayerMenu({ isOpen, onClose }: PlayerMenuProps) {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const requestClose = useAppOverlayRegistration(isOpen, onClose)

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handleEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, requestClose])

  const playerName =
    currentUser?.player?.full_name || currentUser?.first_name || copy.roleLabel
  const playerPhone =
    currentUser?.player?.phone_number ?? currentUser?.phone_number ?? null

  function handleLogoutRequest(): void {
    onClose()
    setIsLogoutConfirmationOpen(true)
  }

  async function handleLogoutConfirm(): Promise<void> {
    setIsLoggingOut(true)
    // Leave player-only pages first (replace, so Back never returns to
    // «طلباتي»), then end the session: `/` shows signed-out court discovery.
    navigate('/', { replace: true })
    try {
      await logout()
    } finally {
      setIsLoggingOut(false)
      setIsLogoutConfirmationOpen(false)
    }
  }

  return (
    <>
      {isOpen ? (
        <div
          aria-label={copy.menuLabel}
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/45"
          dir="rtl"
          role="dialog"
        >
          <button
            aria-label={copy.close}
            className="absolute inset-0 h-full w-full cursor-default"
            onClick={requestClose}
            type="button"
          />
          <aside className="absolute bottom-3 right-3 top-3 flex w-[min(86vw,332px)] flex-col overflow-y-auto rounded-l-[2rem] rounded-r-3xl border border-white/70 bg-[var(--sloty-surface)] p-4 shadow-2xl">
            <div className="sloty-green-surface flex items-start justify-between gap-3 rounded-3xl p-4 text-white shadow-sm">
              <div className="min-w-0">
                <p className="break-words text-base font-black leading-6 text-white">
                  {playerName}
                </p>
                {playerPhone ? (
                  <p className="mt-1 text-xs font-bold leading-5 text-white/80">
                    <bdi dir="ltr">{playerPhone}</bdi>
                  </p>
                ) : null}
                <p className="mt-0.5 text-xs font-bold leading-5 text-white/80">
                  {copy.roleLabel}
                </p>
              </div>
              <button
                aria-label={copy.close}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/14 text-white transition hover:bg-white/22"
                onClick={requestClose}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <nav
              aria-label={copy.menuLabel}
              className="flex flex-col gap-1 py-5"
            >
              {playerMenuItems.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    className={({ isActive }) =>
                      [
                        'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-[15px] font-semibold transition',
                        isActive
                          ? 'bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]'
                          : 'text-[var(--sloty-text-primary)] hover:bg-[var(--sloty-bg)]',
                      ].join(' ')
                    }
                    end={item.end}
                    key={item.path}
                    onClick={onClose}
                    to={item.path}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>

            <section className="mt-auto flex items-center gap-2 pt-6">
              <button
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--sloty-danger)]/20 bg-[var(--sloty-danger-soft)] px-3 py-2 text-[15px] font-black text-[var(--sloty-danger)] transition hover:border-[var(--sloty-danger)]/35 hover:bg-[var(--sloty-danger-soft)]/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sloty-danger)]"
                onClick={handleLogoutRequest}
                type="button"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                <span>{copy.logout}</span>
              </button>
              {/* Call center in the bottom corner: dials, never shows the number. */}
              <a
                aria-label={copy.callUs}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sloty-primary)] text-white shadow-sm transition hover:bg-[var(--sloty-primary-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sloty-primary)]"
                href={slotyCallCenter.href}
                title={copy.callUs}
              >
                <Phone aria-hidden="true" className="h-5 w-5" />
              </a>
            </section>
          </aside>
        </div>
      ) : null}

      <LogoutConfirmationSheet
        isOpen={isLogoutConfirmationOpen}
        isSubmitting={isLoggingOut}
        message={copy.logoutMessage}
        onCancel={() => setIsLogoutConfirmationOpen(false)}
        onConfirm={() => {
          void handleLogoutConfirm()
        }}
      />
    </>
  )
}
