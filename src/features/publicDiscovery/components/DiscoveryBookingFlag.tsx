import { Eye, Zap } from 'lucide-react'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'

export interface DiscoveryBookingFlagProps {
  /** Backend `accepts_player_booking`: players can request a slot online. */
  acceptsPlayerBooking: boolean
}

/**
 * Flag pinned to the top-right (RTL start) corner of a discovery card picture.
 *
 * Green «احجز أونلاين» when players can book the Court from Sloty; a quiet
 * white «المواعيد بس» when they can only see its times. The parent picture
 * wrapper must be `relative`. Clicks pass through to the card link.
 */
export function DiscoveryBookingFlag({ acceptsPlayerBooking }: DiscoveryBookingFlagProps) {
  const baseClassName =
    'pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black shadow-md'

  return acceptsPlayerBooking ? (
    <span
      className={`${baseClassName} bg-[var(--sloty-primary)] text-white`}
      data-testid="discovery-booking-flag"
    >
      <Zap aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {courtDiscoveryCopy.onlineBookingFlag}
    </span>
  ) : (
    <span
      className={`${baseClassName} bg-white/90 text-[var(--sloty-text-muted)]`}
      data-testid="discovery-booking-flag"
    >
      <Eye aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {courtDiscoveryCopy.viewOnlyFlag}
    </span>
  )
}
