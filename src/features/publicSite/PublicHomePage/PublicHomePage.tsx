import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { useOptionalAuth } from '../../../core/auth/useAuth'
import { DiscoveryCourtList } from '../../publicDiscovery/components/DiscoveryCourtList'
import { PublicSiteLayout, PublicSiteSection } from '../components/PublicSiteLayout'
import { homePageCopy, publicSiteNavCopy } from '../publicSite.copy'
import { ABOUT_PATH } from '../publicSite.seo'

const COURTS_HEADING_ID = 'home-courts'

/**
 * Public player discovery at `/` for visitors without a session.
 *
 * The primary SEO and product surface: a short Sloty identity line, then the
 * real football Courts from the public discovery API. Each Court
 * links to its existing guest Public Schedule. Brand and owner content lives
 * on `/about/`, linked once next to the intro (players use the burger). No
 * footer or closing cards: the page ends with the Courts. Players see it too;
 * staff, session errors and installed-PWA launches get the workspace
 * redirect from `HomeRoute`.
 */
export function PublicHomePage() {
  const isPlayer = useOptionalAuth()?.isPlayer === true

  return (
    <PublicSiteLayout
      subtitle={homePageCopy.subtitle}
      title={homePageCopy.heading}
    >
      <div className="max-w-3xl space-y-1">
        <p className="text-base leading-8 text-[var(--sloty-text-primary)]">
          {homePageCopy.intro}
        </p>
        {/* Players have «عن سلوتي» in their burger menu. */}
        {isPlayer ? null : (
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--sloty-primary)] underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30"
            to={ABOUT_PATH}
          >
            {publicSiteNavCopy.about}
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </div>

      <PublicSiteSection id={COURTS_HEADING_ID} title={homePageCopy.courtsTitle}>
        <DiscoveryCourtList labelledBy={COURTS_HEADING_ID} />
      </PublicSiteSection>
    </PublicSiteLayout>
  )
}
