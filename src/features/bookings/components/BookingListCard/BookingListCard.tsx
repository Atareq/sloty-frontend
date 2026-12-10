import { AppCard } from '../../../../shared/components/AppCard/AppCard'
import { StatusChip } from '../../../../shared/components/StatusChip/StatusChip'
import { formatMoneyAmount } from '../../../../shared/utils/money'
import {
  formatBookingDateTimeRangeWithWeekday,
  getBookingCourtLabel,
  getBookingNotes,
} from '../../bookingDisplay.helpers'
import type { Booking } from '../../bookings.types'

interface BookingListCardProps {
  booking: Booking
  minimumDeposit?: string | null
  onSelect?: (booking: Booking) => void
}

/** Compact history row; full operational context belongs to BookingActionSheet. */
export function BookingListCard({
  booking,
  minimumDeposit,
  onSelect,
}: BookingListCardProps) {
  const isClickable = Boolean(onSelect)
  const isRecurring = booking.is_recurring
  const notes = getBookingNotes(booking)
  const hasRemainingAmount = Number(booking.remaining_amount) > 0
  const effectiveMinimumDeposit =
    minimumDeposit ?? (booking as { minimum_deposit?: string | null }).minimum_deposit

  const content = (
    <AppCard className="flex flex-1 flex-col space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="break-words text-base font-bold text-[var(--sloty-text-primary)]">
              {booking.customer_name || 'عميل بدون اسم'}
            </p>
            {isRecurring ? (
              <span
                aria-label="حجز أسبوعي"
                className="shrink-0 text-sm font-semibold text-[var(--sloty-primary-dark)]"
                role="img"
              >
                ↻
              </span>
            ) : null}
          </div>
          <p
            className="mt-1 break-words text-sm font-medium text-[var(--sloty-text-muted)]"
            dir={booking.customer_phone ? 'ltr' : undefined}
          >
            {booking.customer_phone || 'بدون رقم موبايل'}
          </p>
        </div>
        <div className="flex flex-wrap shrink-0 items-center gap-1.5">
          <StatusChip status={booking.status} />
          {hasRemainingAmount ? (
            <span className="rounded-md border border-[var(--sloty-balance-due-border)] bg-[var(--sloty-balance-due-soft)] px-1.5 py-0.5 text-xs font-bold text-[var(--sloty-balance-due)]">
              متبقي: {formatMoneyAmount(booking.remaining_amount, { suffix: 'ج.م' })}
            </span>
          ) : null}
        </div>
      </div>

      <p className="break-words text-sm font-bold text-[var(--sloty-primary-dark)]">
        {formatBookingDateTimeRangeWithWeekday(
          booking.start_time,
          booking.end_time,
        )}
      </p>
      <p className="break-words text-sm font-semibold text-[var(--sloty-text-muted)]">
        {getBookingCourtLabel(booking)}
      </p>
      {effectiveMinimumDeposit ? (
        <p className="text-xs font-semibold text-[var(--sloty-text-muted)]">
          الحد الأدنى للعربون: {formatMoneyAmount(effectiveMinimumDeposit, { suffix: 'ج.م' })}
        </p>
      ) : null}
      {booking.last_status_changed_by_name ? (
        <p className="break-words text-xs font-semibold text-[var(--sloty-text-muted)]">
          آخر تحديث للحالة بواسطة: {booking.last_status_changed_by_name}
        </p>
      ) : null}

      {notes ? (
        <div className="rounded-xl bg-[var(--sloty-bg)] px-3 py-2">
          <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
            ملاحظة
          </p>
          <p className="sloty-booking-card-note mt-1 text-sm font-semibold leading-6 text-[var(--sloty-text-primary)]">
            {notes}
          </p>
        </div>
      ) : null}
    </AppCard>
  )

  if (isClickable && onSelect) {
    return (
      <button
        aria-label={`مراجعة حجز ${booking.customer_name || 'العميل'}`}
        className="flex h-full w-full flex-col rounded-2xl text-right transition hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30"
        onClick={() => onSelect(booking)}
        type="button"
      >
        {content}
      </button>
    )
  }

  return content
}
