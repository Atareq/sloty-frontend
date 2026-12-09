import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2, Hourglass, Phone, XCircle } from 'lucide-react'
import { getApiErrorMessage } from '../../../core/api/apiError.helpers'
import { PlayerMenu } from '../../../layout/PlayerMenu/PlayerMenu'
import { getAppButtonClassName } from '../../../shared/components/AppButton/appButtonStyles'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader'
import { formatArabicDateWithWeekday } from '../../../shared/utils/date'
import { formatMoneyAmount } from '../../../shared/utils/money'
import { SlotTimeRange } from '../../publicSchedule/components/SlotTimeRange'
import { playerBookingCopy } from '../../publicSchedule/playerBooking.copy'
import { extractTime24Hour } from '../../publicSchedule/publicSchedule.helpers'
import { listPlayerBookingRequests } from '../../publicSchedule/publicScheduleApi'
import type {
  PlayerBookingRequest,
  PlayerBookingReviewStatus,
} from '../../publicSchedule/publicSchedule.types'

const reviewStatusView: Record<
  PlayerBookingReviewStatus,
  { label: string; className: string; icon: typeof Hourglass }
> = {
  PENDING: {
    label: 'قيد المراجعة',
    className: 'bg-[var(--sloty-hold-soft)] text-amber-900',
    icon: Hourglass,
  },
  ACCEPTED: {
    label: 'اتأكد الحجز',
    className: 'bg-[var(--sloty-success-soft)] text-[var(--sloty-success)]',
    icon: CheckCircle2,
  },
  REJECTED: {
    label: 'اترفض الطلب',
    className: 'bg-[var(--sloty-danger-soft)] text-[var(--sloty-danger)]',
    icon: XCircle,
  },
}

function cairoDate(isoDateTime: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(isoDateTime))
}

/**
 * «طلباتي»: the logged-in player's own booking requests and the court
 * manager's decision (pending / confirmed / rejected with the reason).
 * The header burger opens `PlayerMenu` (courts, «طلباتي», logout). Each card
 * calls its court for help; Sloty's call center stays in the menu.
 */
export function MyBookingsPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [requests, setRequests] = useState<PlayerBookingRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isActive = true
    listPlayerBookingRequests()
      .then((page) => {
        if (isActive) setRequests(page.results)
      })
      .catch((err: unknown) => {
        if (isActive) setError(getApiErrorMessage(err, 'معرفناش نجيب طلباتك. جرّب تاني.'))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })
    return () => {
      isActive = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-[var(--sloty-bg)]" dir="rtl">
      <PageHeader
        onMenuClick={() => setIsMenuOpen(true)}
        showHomeButton={false}
        showMenuButton
        subtitle="حالة كل حجز طلبته"
        title="طلباتي"
      />
      <PlayerMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <main className="mx-auto max-w-2xl space-y-3 px-4 py-5">
        {isLoading ? (
          <p className="text-center text-sm font-bold text-[var(--sloty-text-muted)]">جاري تحميل طلباتك...</p>
        ) : error ? (
          <p className="rounded-2xl bg-[var(--sloty-danger-soft)] px-3 py-3 text-sm font-bold text-[var(--sloty-danger)]">{error}</p>
        ) : requests.length === 0 ? (
          <AppCard className="space-y-3 text-center">
            <p className="font-black">لسه مطلبتش أي حجز</p>
            <p className="text-sm font-semibold text-[var(--sloty-text-muted)]">اختار ملعب وميعاد متاح واحجز بنفسك.</p>
            <Link className={getAppButtonClassName({ fullWidth: true })} to="/">
              شوف الملاعب
            </Link>
          </AppCard>
        ) : (
          requests.map((request) => {
            const view = reviewStatusView[request.review_status]
            const StatusIcon = view.icon
            const remaining = Number(request.total_price) - Number(request.paid_amount)
            return (
              <AppCard className="space-y-2" key={request.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-black">{request.court.name}</p>
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${view.className}`}>
                    <StatusIcon aria-hidden="true" className="h-3.5 w-3.5" />
                    {view.label}
                  </span>
                </div>
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">{request.club.name}</p>
                <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
                  {formatArabicDateWithWeekday(cairoDate(request.start_time))}
                </p>
                <SlotTimeRange
                  className="font-black text-[var(--sloty-primary-dark)]"
                  endTime={extractTime24Hour(request.end_time)}
                  startTime={extractTime24Hour(request.start_time)}
                />
                {request.review_status === 'ACCEPTED' ? (
                  <p className="flex flex-wrap gap-x-4 text-sm font-semibold text-[var(--sloty-text-muted)]">
                    <span>المدفوع {formatMoneyAmount(request.paid_amount)}</span>
                    {remaining > 0 ? <span>الباقي {formatMoneyAmount(remaining)}</span> : null}
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-[var(--sloty-text-muted)]">
                    العربون {formatMoneyAmount(request.deposit_amount)}
                  </p>
                )}
                {request.review_status === 'REJECTED' && request.termination_reason ? (
                  <p className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]">
                    السبب: {request.termination_reason}
                  </p>
                ) : null}
                {request.club.phone_number ? (
                  <a
                    className={getAppButtonClassName({
                      variant: 'outline',
                      fullWidth: true,
                      className: 'gap-2',
                    })}
                    href={`tel:${request.club.phone_number}`}
                  >
                    <Phone aria-hidden="true" className="h-4 w-4" />
                    {playerBookingCopy.callCourt}
                  </a>
                ) : null}
              </AppCard>
            )
          })
        )}
      </main>
    </div>
  )
}
