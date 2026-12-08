import { useState } from 'react'
import { Check, Hourglass, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { getAppButtonClassName } from '../../../shared/components/AppButton/appButtonStyles'
import { AppCollapsibleSection } from '../../../shared/components/AppCollapsibleSection/AppCollapsibleSection'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import { formatArabicDateWithWeekday } from '../../../shared/utils/date'
import { formatMoneyAmount } from '../../../shared/utils/money'
import { playerBookingCopy as copy } from '../playerBooking.copy'
import { formatEgyptLocalPhone } from '../playerBooking.helpers'
import { SlotTimeRange } from './SlotTimeRange'
import { extractTime24Hour } from '../publicSchedule.helpers'
import type { PlayerBookingRequest } from '../publicSchedule.types'

export interface PublicBookingRequestSuccessSheetProps {
  request: PlayerBookingRequest
  /** The court's phone (Club `phone_number`) for «اتصل بالملعب»; hidden when unknown. */
  courtPhone: string | null
  onClose: () => void
}

function egyptDate(isoDateTime: string): string {
  const date = new Date(isoDateTime)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
  return parts
}

/**
 * Confirmation after a player request: the slot is on hold until the court
 * manager decides. Shows the summary and a 3-step tracker; the main action
 * returns to the schedule (the scroll position is kept — Rule 4).
 *
 * Help stays closed under «عندك مشكلة؟»: the refund note and a call to the
 * court itself. Booking problems belong to the court, so there is no Sloty
 * call-center link here.
 */
export function PublicBookingRequestSuccessSheet({
  request,
  courtPhone,
  onClose,
}: PublicBookingRequestSuccessSheetProps) {
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const methodLabel =
    request.payment_method.method_type === 'INSTAPAY' ? 'InstaPay' : copy.methodWalletSubtitle

  return (
    <AppSheet
      className="md:max-w-md"
      footer={
        <div className="space-y-2">
          <AppButton fullWidth onClick={onClose} type="button">
            {copy.backToSchedule}
          </AppButton>
          <Link
            className={getAppButtonClassName({ variant: 'outline', fullWidth: true })}
            to="/my-bookings"
          >
            {copy.myRequests}
          </Link>
        </div>
      }
      onRequestClose={onClose}
      title={copy.successTitle}
    >
      <div className="space-y-5 p-5 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--sloty-hold-soft)]">
          <Hourglass aria-hidden="true" className="h-9 w-9 text-[var(--sloty-hold)]" />
        </div>
        <div className="space-y-1">
          <h3 className="text-xl font-black text-[var(--sloty-text-primary)]">
            {copy.successHeading}
          </h3>
          <p className="text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]">
            {copy.successBody}
          </p>
        </div>

        <section className="space-y-2 rounded-2xl border border-[var(--sloty-border)] bg-white p-4 text-right">
          <div className="flex items-center justify-between gap-2">
            <p className="font-black text-[var(--sloty-text-primary)]">{request.court.name}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sloty-hold-soft)] px-3 py-1 text-xs font-black text-amber-900">
              <Hourglass aria-hidden="true" className="h-3.5 w-3.5" />
              {copy.reviewPending}
            </span>
          </div>
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            {formatArabicDateWithWeekday(egyptDate(request.start_time))}
          </p>
          <SlotTimeRange
            className="text-lg font-black text-[var(--sloty-primary-dark)]"
            endTime={extractTime24Hour(request.end_time)}
            startTime={extractTime24Hour(request.start_time)}
          />
          <div className="space-y-1.5 border-t border-[var(--sloty-border)] pt-2 text-sm">
            <div className="flex justify-between">
              <span className="font-bold text-[var(--sloty-text-muted)]">{copy.deposit}</span>
              <span className="font-black">
                {formatMoneyAmount(request.deposit_amount, { suffix: 'ج.م' })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-[var(--sloty-text-muted)]">{copy.paymentMethod}</span>
              <span className="font-black">{methodLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-[var(--sloty-text-muted)]">{copy.fromNumber}</span>
              <span className="font-black" dir="ltr">
                {formatEgyptLocalPhone(request.sender_phone)}
              </span>
            </div>
          </div>
        </section>

        <ol className="space-y-3 text-right">
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--sloty-success)] text-white">
              <Check aria-hidden="true" className="h-4 w-4" />
            </span>
            <span className="font-black">{copy.stepSent}</span>
            <span className="text-xs font-bold text-[var(--sloty-text-muted)]">{copy.stepSentWhen}</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--sloty-hold)]">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--sloty-hold)]" />
            </span>
            <span className="font-black">{copy.stepReview}</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="h-7 w-7 rounded-full border-2 border-[var(--sloty-border)]" />
            <span className="font-bold text-[var(--sloty-text-muted)]">{copy.stepConfirmed}</span>
          </li>
        </ol>

        <AppCollapsibleSection
          isOpen={isHelpOpen}
          onToggle={() => setIsHelpOpen((open) => !open)}
          title={copy.problemTitle}
        >
          <p className="text-right text-sm font-semibold leading-6 text-[var(--sloty-text-muted)]">
            {copy.refundNote}
          </p>
          {courtPhone ? (
            <a
              className={getAppButtonClassName({
                variant: 'outline',
                fullWidth: true,
                className: 'gap-2',
              })}
              href={`tel:${courtPhone}`}
            >
              <Phone aria-hidden="true" className="h-4 w-4" />
              {copy.callCourt}
            </a>
          ) : null}
        </AppCollapsibleSection>
      </div>
    </AppSheet>
  )
}
