import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { formatArabicDateWithWeekday } from '../../../shared/utils/date'
import { extractTime24Hour } from '../../publicSchedule/publicSchedule.helpers'
import { listPlayerBookingRequests } from '../../publicSchedule/publicScheduleApi'
import type { PlayerBookingRequest } from '../../publicSchedule/publicSchedule.types'
import { formatTime12Hour } from '../../schedule/scheduleBoard.helpers'
import { homePageCopy } from '../publicSite.copy'

/** Amber notice for the player's soonest request still waiting for the court. */
export function PendingRequestBanner() {
  const [pending, setPending] = useState<PlayerBookingRequest | null>(null)

  useEffect(() => {
    let isActive = true
    listPlayerBookingRequests()
      .then((page) => {
        const soonest = page.results
          .filter((request) => request.review_status === 'PENDING')
          .sort((a, b) => a.start_time.localeCompare(b.start_time))[0]
        if (isActive) setPending(soonest ?? null)
      })
      // The notice is optional; the page works without it.
      .catch(() => {})
    return () => {
      isActive = false
    }
  }, [])

  if (!pending) return null

  return (
    <Link
      className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 transition hover:bg-amber-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:max-w-2xl"
      data-testid="home-pending-request"
      to="/my-bookings"
    >
      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black text-[var(--sloty-text-primary)]">
          {homePageCopy.pendingRequest}
        </span>
        <span className="block truncate text-xs font-bold text-amber-900/80">
          {pending.court.name} · {formatArabicDateWithWeekday(pending.start_time.slice(0, 10))} ·{' '}
          <bdi dir="ltr">{formatTime12Hour(extractTime24Hour(pending.start_time))}</bdi>
        </span>
      </span>
      <ChevronLeft aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" />
    </Link>
  )
}
