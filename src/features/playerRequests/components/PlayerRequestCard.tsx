import { useId, useState } from 'react'
import { Check, CheckCircle2, Pencil, Receipt, Star, ZoomIn } from 'lucide-react'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { formatEgyptLocalPhone, toCopyableAmount } from '../../publicSchedule/playerBooking.helpers'
import { SlotTimeRange } from '../../publicSchedule/components/SlotTimeRange'
import { playerRequestMethodLabels, playerRequestsCopy as copy } from '../playerRequests.copy'
import {
  formatDepositAmount,
  formatRequestDay,
  formatRequestStartTime,
  formatRequestWeekday,
  formatSentAgo,
  parseReceivedAmount,
  toCairoTime24,
} from '../playerRequests.helpers'
import type { PendingPlayerRequest } from '../playerRequests.types'
import { ReceiptZoomOverlay } from './ReceiptZoomOverlay'

export type PlayerRequestConfirmResult =
  | { status: 'confirmed' }
  | { status: 'decided-elsewhere' }
  | { status: 'failed'; message: string | null; amountError: string | null }

export interface PlayerRequestCardProps {
  request: PendingPlayerRequest
  showCourtName: boolean
  canDecide: boolean
  isOffline: boolean
  isHighlighted?: boolean
  confirmedAmount?: string | null
  onConfirm: (
    request: PendingPlayerRequest,
    depositAmount: string,
  ) => Promise<PlayerRequestConfirmResult>
  onReject: (request: PendingPlayerRequest) => void
  onOpenPlayer: (request: PendingPlayerRequest) => void
}

type DepositBoxMode = 'ask' | 'other'

export function PlayerRequestCard({
  canDecide,
  confirmedAmount = null,
  isHighlighted = false,
  isOffline,
  onConfirm,
  onOpenPlayer,
  onReject,
  request,
  showCourtName,
}: PlayerRequestCardProps) {
  const amountInputId = useId()
  const amountErrorId = useId()
  const [isZoomOpen, setIsZoomOpen] = useState(false)
  const [mode, setMode] = useState<DepositBoxMode>('ask')
  const [amountInput, setAmountInput] = useState('')
  const [amountError, setAmountError] = useState<string | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const expectedAmount = toCopyableAmount(request.expected_deposit)
  const expectedLabel = formatDepositAmount(request.expected_deposit)
  const typedAmount = parseReceivedAmount(amountInput)
  const receiptUrl = request.proof.receipt_url
  const methodLabel =
    playerRequestMethodLabels[request.proof.method_type] ?? request.proof.method_type
  const ratingAverage = request.player.rating.average

  if (confirmedAmount !== null) {
    return (
      <section
        className="flex items-center gap-3 rounded-2xl border border-[var(--sloty-primary)]/20 bg-[var(--sloty-soft-mint)] p-4"
        id={`player-request-${request.id}`}
        role="status"
      >
        <CheckCircle2 aria-hidden="true" className="h-7 w-7 shrink-0 text-[var(--sloty-success)]" />
        <div className="min-w-0">
          <p className="text-base font-black text-[var(--sloty-text-primary)]">
            {copy.confirmedTitle}
          </p>
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            {request.player.name} · {formatRequestWeekday(request.start_time)}{' '}
            <bdi dir="ltr">{formatRequestStartTime(request.start_time)}</bdi> ·{' '}
            {copy.depositShort(formatDepositAmount(confirmedAmount))}
          </p>
        </div>
      </section>
    )
  }

  async function submit(depositAmount: string): Promise<void> {
    setIsSubmitting(true)
    setGeneralError(null)
    setAmountError(null)
    const result = await onConfirm(request, depositAmount)
    if (result.status === 'confirmed') {
      // The page shrinks the card, then removes it.
      return
    }
    setIsSubmitting(false)
    if (result.status === 'decided-elsewhere') {
      // The page refreshes the list; this card normally leaves it.
      return
    }
    if (result.amountError) {
      setMode('other')
      setAmountInput((current) => current || depositAmount)
      setAmountError(result.amountError)
      return
    }
    setGeneralError(result.message ?? copy.confirmFailed)
  }

  function handleConfirmFull(): void {
    if (isOffline || isSubmitting) return
    void submit(expectedAmount)
  }

  function handleConfirmOther(): void {
    if (isOffline || isSubmitting) return
    if (!typedAmount) {
      setAmountError(copy.amountRequired)
      return
    }
    void submit(typedAmount)
  }

  function openOtherAmount(): void {
    setMode('other')
    setAmountInput(expectedAmount)
    setAmountError(null)
    setGeneralError(null)
  }

  function backToQuestion(): void {
    setMode('ask')
    setAmountError(null)
    setGeneralError(null)
  }

  return (
    <article
      className={[
        'space-y-3 rounded-2xl border bg-[var(--sloty-surface)] p-4 shadow-[var(--sloty-shadow)] scroll-mt-24',
        isHighlighted
          ? 'border-[var(--sloty-primary)] ring-2 ring-[var(--sloty-primary)]/40'
          : 'border-[var(--sloty-border)]',
      ].join(' ')}
      id={`player-request-${request.id}`}
    >
      {receiptUrl ? (
        <button
          aria-label={copy.zoomReceipt}
          className="relative block h-44 w-full overflow-hidden rounded-2xl bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/40 sm:h-52"
          onClick={() => setIsZoomOpen(true)}
          type="button"
        >
          <img
            alt={copy.receiptAlt}
            className="h-full w-full object-cover"
            loading="lazy"
            src={receiptUrl}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[var(--sloty-text-primary)] shadow-md"
          >
            <ZoomIn className="h-5 w-5" />
          </span>
        </button>
      ) : (
        <div className="flex h-28 w-full flex-col items-center justify-center gap-1 rounded-2xl bg-slate-100 text-[var(--sloty-text-muted)]">
          <Receipt aria-hidden="true" className="h-8 w-8" />
          <p className="text-xs font-bold">{copy.noReceipt}</p>
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-base font-black text-[var(--sloty-text-primary)]">
          {copy.from} <bdi dir="ltr">{formatEgyptLocalPhone(request.proof.sender_phone)}</bdi> ·{' '}
          {methodLabel}
        </p>
        <div className="flex flex-wrap items-center gap-x-1 text-sm font-bold text-[var(--sloty-text-primary)]">
          <span className="text-[var(--sloty-text-muted)]">{copy.slotLabel}</span>
          {showCourtName ? <span>{request.court.name} ·</span> : null}
          <span>{formatRequestDay(request.start_time)} ·</span>
          <SlotTimeRange
            className="font-black text-[var(--sloty-primary-dark)]"
            endTime={toCairoTime24(request.end_time)}
            startTime={toCairoTime24(request.start_time)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            aria-label={copy.openPlayer(request.player.name)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl text-sm font-black text-[var(--sloty-primary)] underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30"
            onClick={() => onOpenPlayer(request)}
            type="button"
          >
            <span>{request.player.name}</span>
            {ratingAverage !== null ? (
              <span className="inline-flex items-center gap-0.5">
                <Star aria-hidden="true" className="h-4 w-4 fill-current" />
                <bdi dir="ltr">{ratingAverage}</bdi>
              </span>
            ) : (
              <span className="font-bold text-[var(--sloty-text-muted)]">· {copy.newPlayer}</span>
            )}
          </button>
          <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
            {formatSentAgo(request.created)}
          </p>
        </div>
      </div>

      {canDecide ? (
        <div className="space-y-3 rounded-2xl bg-[var(--sloty-soft-mint)] p-4">
          {mode === 'ask' ? (
            <>
              <h3 className="text-base font-black text-[var(--sloty-text-primary)]">
                {copy.question}
              </h3>
              {isOffline ? (
                <p className="text-xs font-bold text-amber-900">{copy.offline}</p>
              ) : null}
              <AppButton
                className="min-h-12 text-base font-black"
                disabled={isOffline || isSubmitting}
                fullWidth
                onClick={handleConfirmFull}
              >
                {isSubmitting ? (
                  copy.confirming
                ) : (
                  <>
                    <Check aria-hidden="true" className="me-1.5 h-5 w-5" />
                    {copy.yesArrived(expectedLabel)}
                  </>
                )}
              </AppButton>
              <div className="flex items-center justify-between gap-3">
                <button
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-sm font-black text-[var(--sloty-primary)] disabled:opacity-60"
                  disabled={isOffline || isSubmitting}
                  onClick={openOtherAmount}
                  type="button"
                >
                  <Pencil aria-hidden="true" className="h-4 w-4" />
                  {copy.otherAmount}
                </button>
                <button
                  className="inline-flex min-h-11 items-center rounded-xl px-1 text-sm font-black text-[var(--sloty-danger)] disabled:opacity-60"
                  disabled={isOffline || isSubmitting}
                  onClick={() => onReject(request)}
                  type="button"
                >
                  {copy.notArrived}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label
                  className="block text-sm font-bold text-[var(--sloty-text-primary)]"
                  htmlFor={amountInputId}
                >
                  {copy.amountLabel}
                </label>
                <div className="relative">
                  <input
                    aria-describedby={amountError ? amountErrorId : undefined}
                    aria-invalid={amountError ? true : undefined}
                    autoComplete="off"
                    className={[
                      'h-12 w-full rounded-2xl border bg-white pe-14 ps-4 text-base font-black text-[var(--sloty-text-primary)] outline-none focus:ring-2',
                      amountError
                        ? 'border-[var(--sloty-danger)] focus:ring-[var(--sloty-danger)]/20'
                        : 'border-[var(--sloty-primary)] focus:ring-[var(--sloty-primary)]/20',
                    ].join(' ')}
                    disabled={isSubmitting}
                    id={amountInputId}
                    inputMode="decimal"
                    onChange={(event) => {
                      setAmountInput(event.target.value)
                      setAmountError(null)
                    }}
                    value={amountInput}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm font-bold text-[var(--sloty-text-muted)]"
                  >
                    ج.م
                  </span>
                </div>
                {amountError ? (
                  <p className="text-xs font-bold text-[var(--sloty-danger)]" id={amountErrorId}>
                    {amountError}
                  </p>
                ) : null}
              </div>
              {isOffline ? (
                <p className="text-xs font-bold text-amber-900">{copy.offline}</p>
              ) : null}
              <AppButton
                className="min-h-12 text-base font-black"
                disabled={isOffline || isSubmitting}
                fullWidth
                onClick={handleConfirmOther}
              >
                {isSubmitting
                  ? copy.confirming
                  : typedAmount
                    ? copy.confirmWith(formatDepositAmount(typedAmount))
                    : copy.confirm}
              </AppButton>
              <button
                className="mx-auto flex min-h-11 items-center rounded-xl px-4 text-sm font-black text-[var(--sloty-text-muted)] disabled:opacity-60"
                disabled={isSubmitting}
                onClick={backToQuestion}
                type="button"
              >
                {copy.back}
              </button>
            </>
          )}
          {generalError ? (
            <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
              {generalError}
            </p>
          ) : null}
        </div>
      ) : null}

      {isZoomOpen && receiptUrl ? (
        <ReceiptZoomOverlay imageUrl={receiptUrl} onClose={() => setIsZoomOpen(false)} />
      ) : null}
    </article>
  )
}
