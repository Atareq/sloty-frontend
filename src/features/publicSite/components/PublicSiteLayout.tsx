import { useState, type ReactNode } from 'react'
import { ChevronLeft, LogIn } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useOptionalAuth } from '../../../core/auth/useAuth'
import { PlayerMenu } from '../../../layout/PlayerMenu/PlayerMenu'
import { RouteScrollReset } from '../../../layout/RouteScrollReset'
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader'
import { publicSiteNavCopy } from '../publicSite.copy'

export interface PublicBreadcrumb {
  label: string
  /** Omit for the current page. */
  to?: string
}

export interface PublicSiteLayoutProps {
  /** Page H1, rendered by the shared `PageHeader`. */
  title: string
  /** Optional; omit when the page content already states the message. */
  subtitle?: string
  breadcrumbs?: readonly PublicBreadcrumb[]
  children: ReactNode
}

const breadcrumbLinkClassName =
  'inline-flex min-h-11 items-center rounded-xl px-1 text-sm font-bold text-[var(--sloty-text-primary)] underline-offset-4 transition hover:text-[var(--sloty-primary)] hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30'

/**
 * Staff login entry in the public header.
 *
 * Solid white so it stays readable on the green header and on the white
 * collapsed header bar. `rel="nofollow"`: login is not an SEO target.
 */
function PublicStaffLoginLink() {
  return (
    <Link
      className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-emerald-100 bg-white px-3 text-sm font-bold text-[var(--sloty-primary-dark)] shadow-sm transition hover:bg-[var(--sloty-soft-mint)] focus:outline-none focus:ring-2 focus:ring-white/70 sm:px-4"
      rel="nofollow"
      to="/login"
    >
      <LogIn aria-hidden="true" className="h-5 w-5 shrink-0" />
      <span>{publicSiteNavCopy.login}</span>
    </Link>
  )
}

function PublicBreadcrumbs({ items }: { items: readonly PublicBreadcrumb[] }) {
  return (
    <nav aria-label={publicSiteNavCopy.breadcrumbLabel}>
      <ol className="flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--sloty-text-muted)]">
        {items.map((item, index) => (
          <li className="flex items-center gap-1" key={item.label}>
            {index > 0 ? (
              <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            ) : null}
            {item.to ? (
              <Link className={breadcrumbLinkClassName} to={item.to}>
                {item.label}
              </Link>
            ) : (
              <span
                aria-current="page"
                className="font-bold text-[var(--sloty-text-primary)]"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/**
 * Shared frame for Sloty's public, indexable pages.
 *
 * Uses the canonical `PageHeader` (its title is the page H1) outside
 * `AppShell`, like the guest Public Schedule. There is no footer: the home
 * page links to About next to its intro, About links home in its breadcrumb,
 * and a logged-in player reaches both from the burger. Pages never touch the
 * document head; route SEO is owned by `SeoRouteBoundary`. Navigation between
 * public pages starts at the top via the canonical `RouteScrollReset`.
 *
 * A logged-in player sees the burger (`PlayerMenu`: الملاعب, طلباتي,
 * عن سلوتي, logout, call) instead of the login link. The build-time SEO
 * prerender has no `AuthProvider`, so auth is read with `useOptionalAuth()`
 * and falls back to the signed-out view.
 */
export function PublicSiteLayout({
  title,
  subtitle,
  breadcrumbs,
  children,
}: PublicSiteLayoutProps) {
  const { pathname } = useLocation()
  const isPlayer = useOptionalAuth()?.isPlayer === true
  const [isPlayerMenuOpen, setIsPlayerMenuOpen] = useState(false)

  return (
    <div className="flex min-h-svh flex-col bg-[var(--sloty-bg)]" dir="rtl">
      <RouteScrollReset />
      <PageHeader
        endAction={isPlayer ? undefined : <PublicStaffLoginLink />}
        onMenuClick={() => setIsPlayerMenuOpen(true)}
        resetKey={pathname}
        showMenuButton={isPlayer}
        subtitle={subtitle}
        title={title}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {breadcrumbs ? <PublicBreadcrumbs items={breadcrumbs} /> : null}
        {children}
      </main>
      {isPlayer ? (
        <PlayerMenu
          isOpen={isPlayerMenuOpen}
          onClose={() => setIsPlayerMenuOpen(false)}
        />
      ) : null}
    </div>
  )
}

export interface PublicSiteSectionProps {
  id: string
  title: string
  children: ReactNode
}

/** Titled content block (H2) used by public pages. */
export function PublicSiteSection({ id, title, children }: PublicSiteSectionProps) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2
        className="text-lg font-black text-[var(--sloty-text-primary)] sm:text-xl"
        id={id}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}
