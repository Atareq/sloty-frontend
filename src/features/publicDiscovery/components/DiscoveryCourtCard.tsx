import { useState } from 'react'
import { MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { CourtSizeChip } from '../../../shared/components/CourtSizeChip/CourtSizeChip'
import { CourtSurfaceChip } from '../../../shared/components/CourtSurfaceChip/CourtSurfaceChip'
import { buildPublicCourtSchedulePath } from '../../publicSchedule/publicSchedule.helpers'
import { formatTime12Hour } from '../../schedule/scheduleBoard.helpers'
import { courtDiscoveryCopy } from '../publicDiscovery.copy'
import type { DiscoveryCourt } from '../publicDiscovery.types'
import { CourtImagePlaceholder } from './CourtImagePlaceholder'
import { DiscoveryBookingFlag } from './DiscoveryBookingFlag'

export interface DiscoveryCourtCardProps {
  court: DiscoveryCourt
  /** Searched date (`YYYY-MM-DD`) carried into the Public Schedule. */
  handoffDate?: string | null
}

/**
 * One real Court: photo, name, address, chips, booking flag, and the Backend
 * `matchingTimes` when the player picked hours. The Court name link covers the
 * whole card; the time links sit above it, so nothing is nested.
 */
export function DiscoveryCourtCard({ court, handoffDate = null }: DiscoveryCourtCardProps) {
  const [hasImageError, setHasImageError] = useState(false)
  const showImage = court.imageUrl !== null && !hasImageError
  const schedulePath = buildPublicCourtSchedulePath(
    court.clubSlug,
    court.courtId,
    handoffDate ? { date: handoffDate } : null,
  )

  return (
    <article
      className="relative flex h-full flex-col gap-3 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] p-3 shadow-[var(--sloty-shadow)] transition hover:border-[var(--sloty-primary)] focus-within:ring-2 focus-within:ring-[var(--sloty-primary)]/30"
      data-testid="discovery-court-card"
    >
      <div className="flex items-start gap-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--sloty-soft-mint)]">
          {showImage ? (
            <img
              alt={courtDiscoveryCopy.imageAlt(court.courtName)}
              className="h-full w-full object-cover"
              decoding="async"
              loading="lazy"
              onError={() => setHasImageError(true)}
              src={court.imageUrl ?? undefined}
            />
          ) : (
            <CourtImagePlaceholder />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-base font-black leading-7 text-[var(--sloty-text-primary)]">
            <Link
              className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus:outline-none"
              to={schedulePath}
            >
              {court.courtName}
            </Link>
          </h3>
          {court.addressLabel ? (
            <p className="flex items-start gap-1 text-sm leading-6 text-[var(--sloty-text-muted)]">
              <MapPin aria-hidden="true" className="mt-1 h-3.5 w-3.5 shrink-0" />
              <span>{court.addressLabel}</span>
            </p>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            <DiscoveryBookingFlag acceptsPlayerBooking={court.acceptsPlayerBooking} />
            {court.sizeLabel ? <CourtSizeChip label={court.sizeLabel} /> : null}
            {court.surfaceType ? <CourtSurfaceChip surface={court.surfaceType} /> : null}
          </div>
        </div>
      </div>

      {court.matchingTimes.length > 0 ? (
        <div
          className="relative z-10 space-y-2 border-t border-[var(--sloty-border)] pt-3"
          data-testid="discovery-matching-times"
        >
          <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
            {courtDiscoveryCopy.availableMatchingTimesLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {court.matchingTimes.map((time) => {
              const time12 = formatTime12Hour(time)

              return (
                <Link
                  aria-label={courtDiscoveryCopy.matchingTimeAriaLabel(court.courtName, time, time12)}
                  className="inline-flex min-h-11 min-w-[76px] items-center justify-center rounded-xl border-2 border-[#22C55E] bg-white px-3 text-sm font-black text-[var(--sloty-primary-dark)] transition hover:bg-[var(--sloty-soft-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sloty-primary)]/40"
                  data-testid={`discovery-matching-time-${time}`}
                  key={time}
                  to={buildPublicCourtSchedulePath(
                    court.clubSlug,
                    court.courtId,
                    handoffDate ? { date: handoffDate, time } : null,
                  )}
                >
                  <bdi dir="ltr">{time12}</bdi>
                </Link>
              )
            })}
          </div>
        </div>
      ) : null}
    </article>
  )
}
