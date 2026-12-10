import { ChevronLeft, Hourglass } from 'lucide-react'
import { Link } from 'react-router'
import { appRoutes } from '../../../shared/navigation/appRoutes'
import { playerRequestsCopy as copy } from '../playerRequests.copy'
import { formatPendingPlayerRequestsBanner } from '../playerRequests.helpers'
import { usePlayerRequestsCount } from '../playerRequestsCountContext'

export function PendingPlayerRequestsBanner() {
  const { count } = usePlayerRequestsCount()

  if (count <= 0) {
    return null
  }

  return (
    <Link
      className="flex min-h-14 items-center gap-3 rounded-2xl border border-amber-200 bg-[var(--sloty-hold-soft)] px-4 py-3 text-amber-950 shadow-[var(--sloty-shadow)] transition hover:border-amber-300 focus:outline-none focus:ring-2 focus:ring-[var(--sloty-hold)]/40"
      to={appRoutes.playerRequests}
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-200/70 text-amber-700"
      >
        <Hourglass className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-black">
        {formatPendingPlayerRequestsBanner(count)}
      </span>
      <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-black text-[var(--sloty-primary-dark)]">
        {copy.review}
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      </span>
    </Link>
  )
}
