import { Eye, Zap } from 'lucide-react'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'

export interface DiscoveryBookingFlagProps {
  /** Backend `accepts_player_booking`: players can request a slot online. */
  acceptsPlayerBooking: boolean
}

/** Small card pill: green «احجز أونلاين» or a quiet «المواعيد بس». */
export function DiscoveryBookingFlag({ acceptsPlayerBooking }: DiscoveryBookingFlagProps) {
  const baseClassName =
    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-black'

  return acceptsPlayerBooking ? (
    <span
      className={`${baseClassName} bg-[var(--sloty-soft-mint)] text-[var(--sloty-primary-dark)]`}
      data-testid="discovery-booking-flag"
    >
      <Zap aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {courtDiscoveryCopy.onlineBookingFlag}
    </span>
  ) : (
    <span
      className={`${baseClassName} bg-[var(--sloty-bg)] text-[var(--sloty-text-muted)]`}
      data-testid="discovery-booking-flag"
    >
      <Eye aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {courtDiscoveryCopy.viewOnlyFlag}
    </span>
  )
}
