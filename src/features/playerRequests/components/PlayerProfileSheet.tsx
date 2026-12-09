import { useEffect, useId, useState } from 'react'
import { Ban, Phone, Star } from 'lucide-react'
import { getApiErrorMessage } from '../../../core/api/apiError.helpers'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import { StatusChip } from '../../../shared/components/StatusChip/StatusChip'
import { formatEgyptLocalPhone } from '../../publicSchedule/playerBooking.helpers'
import { BACKEND_BOOKING_STATUSES } from '../../schedule/scheduleApi.types'
import { playerRequestsCopy as copy } from '../playerRequests.copy'
import {
  formatRatingsCount,
  formatRequestDay,
  formatRequestStartTime,
  getPlayerInitials,
} from '../playerRequests.helpers'
import {
  blockPlayer,
  getPlayerProfileSummary,
  ratePlayer,
  unblockPlayer,
} from '../playerRequestsApi'
import type { PlayerProfileClubSummary } from '../playerRequests.types'
import { BlockPlayerSheet } from './BlockPlayerSheet'

export interface PlayerProfileSheetProps {
  clubSlug: string
  playerProfileId: number
  playerName: string
  canManage: boolean
  isOffline: boolean
  onClose: () => void
}

const STAR_VALUES = [1, 2, 3, 4, 5] as const

function isKnownBookingStatus(
  status: string,
): status is (typeof BACKEND_BOOKING_STATUSES)[number] {
  return (BACKEND_BOOKING_STATUSES as readonly string[]).includes(status)
}

export function PlayerProfileSheet({
  canManage,
  clubSlug,
  isOffline,
  onClose,
  playerName,
  playerProfileId,
}: PlayerProfileSheetProps) {
  const ratingLabelId = useId()
  const [summary, setSummary] = useState<PlayerProfileClubSummary | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [ratingError, setRatingError] = useState<string | null>(null)
  const [isRating, setIsRating] = useState(false)
  const [isBlockSheetOpen, setIsBlockSheetOpen] = useState(false)
  const [blockError, setBlockError] = useState<string | null>(null)
  const [isBlocking, setIsBlocking] = useState(false)
  const [unblockError, setUnblockError] = useState<string | null>(null)
  const [isUnblocking, setIsUnblocking] = useState(false)

  useEffect(() => {
    let isActive = true
    getPlayerProfileSummary(clubSlug, playerProfileId)
      .then((data) => {
        if (isActive) {
          setSummary(data)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (isActive) setLoadError(getApiErrorMessage(error, copy.profileLoadFailed))
      })
    return () => {
      isActive = false
    }
  }, [clubSlug, loadAttempt, playerProfileId])

  function retryLoad(): void {
    setLoadError(null)
    setLoadAttempt((attempt) => attempt + 1)
  }

  async function handleRate(stars: number): Promise<void> {
    if (!summary || isRating) return
    if (isOffline) {
      setRatingError(copy.offlineProfile)
      return
    }
    setIsRating(true)
    setRatingError(null)
    try {
      const rating = await ratePlayer(clubSlug, playerProfileId, stars)
      setSummary((current) => (current ? { ...current, rating } : current))
    } catch (error) {
      // 403 PLAYER_RATING_NOT_ALLOWED: show the Backend message as is.
      setRatingError(getApiErrorMessage(error, copy.rateFailed))
    } finally {
      setIsRating(false)
    }
  }

  async function handleBlock(reason: string): Promise<void> {
    if (isOffline) {
      setBlockError(copy.offlineProfile)
      return
    }
    setIsBlocking(true)
    setBlockError(null)
    try {
      const result = await blockPlayer(clubSlug, playerProfileId, reason)
      setSummary((current) =>
        current ? { ...current, is_blocked: result?.is_blocked ?? true } : current,
      )
      setIsBlockSheetOpen(false)
    } catch (error) {
      setBlockError(getApiErrorMessage(error, copy.blockFailed))
    } finally {
      setIsBlocking(false)
    }
  }

  async function handleUnblock(): Promise<void> {
    if (isOffline) {
      setUnblockError(copy.offlineProfile)
      return
    }
    setIsUnblocking(true)
    setUnblockError(null)
    try {
      const result = await unblockPlayer(clubSlug, playerProfileId)
      setSummary((current) =>
        current ? { ...current, is_blocked: result?.is_blocked ?? false } : current,
      )
    } catch (error) {
      setUnblockError(getApiErrorMessage(error, copy.unblockFailed))
    } finally {
      setIsUnblocking(false)
    }
  }

  const displayName = summary?.name ?? playerName

  return (
    <>
      <AppSheet className="md:max-w-lg" isOpen onRequestClose={onClose} title={copy.profileTitle}>
        <div className="space-y-5 p-5 text-right">
          {!summary && !loadError ? (
            <p className="text-center text-sm font-bold text-[var(--sloty-text-muted)]">
              {copy.profileLoading}
            </p>
          ) : null}

          {loadError && !summary ? (
            <div className="space-y-3 text-center">
              <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
                {loadError}
              </p>
              <AppButton onClick={retryLoad} variant="secondary">
                {copy.retry}
              </AppButton>
            </div>
          ) : null}

          {summary ? (
            <>
              <div className="flex flex-col items-center gap-2 text-center">
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--sloty-soft-mint)] text-xl font-black text-[var(--sloty-primary-dark)]"
                >
                  {getPlayerInitials(displayName)}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <p className="text-xl font-black text-[var(--sloty-text-primary)]">
                    {displayName}
                  </p>
                  {summary.is_blocked ? (
                    <span className="rounded-full bg-[var(--sloty-danger-soft)] px-2.5 py-0.5 text-xs font-black text-[var(--sloty-danger)]">
                      {copy.blockedChip}
                    </span>
                  ) : null}
                </div>
                {summary.rating.average !== null ? (
                  <p className="inline-flex items-center gap-1 text-sm font-bold text-[var(--sloty-text-muted)]">
                    <Star aria-hidden="true" className="h-4 w-4 fill-current text-[var(--sloty-primary)]" />
                    <bdi className="font-black text-[var(--sloty-text-primary)]" dir="ltr">
                      {summary.rating.average}
                    </bdi>
                    <span>{formatRatingsCount(summary.rating.count)}</span>
                  </p>
                ) : (
                  <p className="text-sm font-bold text-[var(--sloty-text-muted)]">{copy.newPlayer}</p>
                )}
                <div className="flex items-center gap-3">
                  <bdi className="text-base font-bold text-[var(--sloty-text-muted)]" dir="ltr">
                    {formatEgyptLocalPhone(summary.phone)}
                  </bdi>
                  <a
                    aria-label={copy.callPlayer}
                    className="sloty-green-surface-button flex h-11 w-11 items-center justify-center rounded-full text-white shadow-sm"
                    href={`tel:${summary.phone}`}
                  >
                    <Phone aria-hidden="true" className="h-5 w-5" />
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <dl className="grid grid-cols-3 gap-2">
                  {[
                    { label: copy.statsBookings, value: summary.stats.bookings },
                    { label: copy.statsNoShows, value: summary.stats.no_shows },
                    { label: copy.statsCancellations, value: summary.stats.cancellations },
                  ].map((stat) => (
                    <div
                      className="flex flex-col-reverse items-center rounded-2xl border border-[var(--sloty-border)] bg-white px-2 py-3"
                      key={stat.label}
                    >
                      <dt className="text-xs font-bold text-[var(--sloty-text-muted)]">{stat.label}</dt>
                      <dd className="text-2xl font-black text-[var(--sloty-text-primary)]">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-center text-xs font-bold text-[var(--sloty-text-muted)]">
                  {copy.statsScope}
                </p>
              </div>

              {canManage ? (
                summary.can_rate ? (
                  <div className="space-y-2 rounded-2xl border border-[var(--sloty-border)] bg-white p-4 text-center">
                    <p className="text-sm font-black text-[var(--sloty-text-primary)]" id={ratingLabelId}>
                      {copy.yourRating}
                    </p>
                    <div
                      aria-labelledby={ratingLabelId}
                      className="flex justify-center gap-1"
                      role="radiogroup"
                    >
                      {STAR_VALUES.map((stars) => {
                        const mine = summary.rating.mine ?? 0
                        const isFilled = stars <= mine
                        return (
                          <button
                            aria-checked={summary.rating.mine === stars}
                            aria-label={copy.starAria(stars)}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--sloty-primary)] transition hover:bg-[var(--sloty-soft-mint)] disabled:opacity-60"
                            disabled={isRating}
                            key={stars}
                            onClick={() => void handleRate(stars)}
                            role="radio"
                            type="button"
                          >
                            <Star
                              aria-hidden="true"
                              className={[
                                'h-7 w-7',
                                isFilled ? 'fill-current' : 'text-[var(--sloty-text-muted)]',
                              ].join(' ')}
                            />
                          </button>
                        )
                      })}
                    </div>
                    {ratingError ? (
                      <p className="text-xs font-bold text-[var(--sloty-danger)]" role="alert">
                        {ratingError}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-center text-sm font-semibold text-[var(--sloty-text-muted)]">
                    {copy.rateLater}
                  </p>
                )
              ) : null}

              {summary.recent_bookings.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-black text-[var(--sloty-text-primary)]">
                    {copy.recentBookings}
                  </h3>
                  <ul className="divide-y divide-[var(--sloty-border)] rounded-2xl border border-[var(--sloty-border)] bg-white">
                    {summary.recent_bookings.map((booking) => (
                      <li className="flex items-center justify-between gap-3 px-4 py-3" key={booking.id}>
                        <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                          {booking.court_name} · {formatRequestDay(booking.start_time)} ·{' '}
                          <bdi dir="ltr">{formatRequestStartTime(booking.start_time)}</bdi>
                        </p>
                        {isKnownBookingStatus(booking.status) ? (
                          <StatusChip
                            className="shrink-0"
                            label={booking.review_status === 'PENDING' ? copy.reviewPending : undefined}
                            status={booking.status}
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {canManage ? (
                <div className="space-y-2 border-t border-[var(--sloty-border)] pt-5">
                  {summary.is_blocked ? (
                    <AppButton
                      disabled={isUnblocking || isOffline}
                      fullWidth
                      onClick={() => void handleUnblock()}
                      variant="secondary"
                    >
                      {isUnblocking ? copy.unblocking : copy.unblock}
                    </AppButton>
                  ) : (
                    <>
                      <button
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[var(--sloty-danger)]/25 bg-white px-4 py-2 text-sm font-black text-[var(--sloty-danger)] transition hover:bg-[var(--sloty-danger-soft)] disabled:opacity-60"
                        disabled={isOffline}
                        onClick={() => {
                          setBlockError(null)
                          setIsBlockSheetOpen(true)
                        }}
                        type="button"
                      >
                        <Ban aria-hidden="true" className="h-4 w-4" />
                        {copy.block}
                      </button>
                      <p className="text-center text-xs font-bold text-[var(--sloty-text-muted)]">
                        {copy.blockHelper}
                      </p>
                    </>
                  )}
                  {isOffline ? (
                    <p className="text-center text-xs font-bold text-amber-900">{copy.offlineProfile}</p>
                  ) : null}
                  {unblockError ? (
                    <p className="text-center text-xs font-bold text-[var(--sloty-danger)]" role="alert">
                      {unblockError}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </AppSheet>

      {isBlockSheetOpen ? (
        <BlockPlayerSheet
          error={blockError}
          isOffline={isOffline}
          isSubmitting={isBlocking}
          onClose={() => setIsBlockSheetOpen(false)}
          onConfirm={(reason) => void handleBlock(reason)}
          playerName={displayName}
        />
      ) : null}
    </>
  )
}
