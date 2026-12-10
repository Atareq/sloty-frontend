import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Country } from 'react-phone-number-input'
import { Clock, ExternalLink, ShieldCheck, Wallet, Zap } from 'lucide-react'
import { getApiFieldErrors, getFirstFieldErrorMessage } from '../../../core/api/apiError.helpers'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { getAppButtonClassName } from '../../../shared/components/AppButton/appButtonStyles'
import { AppProgressSteps } from '../../../shared/components/AppProgressSteps/AppProgressSteps'
import { AppSheet } from '../../../shared/components/AppSheet/AppSheet'
import { CallCenterLink } from '../../../shared/components/CallCenterLink/CallCenterLink'
import { CopyValueRow } from '../../../shared/components/CopyValueRow/CopyValueRow'
import { ImageUploadField } from '../../../shared/components/ImageUploadField/ImageUploadField'
import { SlotyPhoneNumberInput } from '../../../shared/components/PhoneNumberInput/PhoneNumberInput'
import { SelectableOptionCard } from '../../../shared/components/SelectableOptionCard/SelectableOptionCard'
import { formatMoneyAmount } from '../../../shared/utils/money'
import {
  normalizeSlotyPhoneNumber,
  validatePhoneNumber,
} from '../../../shared/validation/phone'
import { playerBookingCopy as copy } from '../playerBooking.copy'
import {
  createClientRequestId,
  formatEgyptLocalPhone,
  getPlayerBookingErrorMessage,
  toCopyableAmount,
  toLocalPhoneDigits,
} from '../playerBooking.helpers'
import { createPlayerBookingRequest } from '../publicScheduleApi'
import { SlotTimeRange } from './SlotTimeRange'
import type {
  PlayerBookingRequest,
  PublicPaymentMethod,
  PublicPlayerBooking,
  PublicScheduleSlot,
} from '../publicSchedule.types'

export interface PublicBookingRequestSheetProps {
  isOpen: boolean
  clubSlug: string
  courtId: number
  courtName: string
  /** Arabic date label, e.g. «الجمعة، 11 ديسمبر». */
  dateLabel: string
  slot: PublicScheduleSlot
  playerBooking: PublicPlayerBooking
  defaultName: string
  /** The logged-in player's account phone (E.164). */
  accountPhone: string | null
  onClose: () => void
  onSubmitted: (request: PlayerBookingRequest) => void
}

interface BookingDraft {
  customerName: string
  notes: string
  methodId: number | null
  senderPhone: string
}

interface FieldErrors {
  customerName?: string
  methodId?: string
  senderPhone?: string
  receipt?: string
}

const TOTAL_STEPS = 3

function draftStorageKey(clubSlug: string, courtId: number, slot: PublicScheduleSlot) {
  return `sloty.playerBookingDraft.${clubSlug}.${courtId}.${slot.raw.start_time}`
}

function readDraft(key: string): Partial<BookingDraft> {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Partial<BookingDraft>) : {}
  } catch {
    return {}
  }
}

function MethodIcon({ method }: { method: PublicPaymentMethod }) {
  return method.method_type === 'INSTAPAY' ? (
    <Zap aria-hidden="true" className="h-5 w-5 text-[var(--sloty-instapay)]" />
  ) : (
    <Wallet aria-hidden="true" className="h-5 w-5 text-[var(--sloty-wallet)]" />
  )
}

function SectionHeader({ step, title }: { step: number; title: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--sloty-primary)] text-sm font-black text-white">
        {step}
      </span>
      <h3 className="text-base font-black text-[var(--sloty-text-primary)]">{title}</h3>
    </div>
  )
}

/**
 * Player booking request (logged-in PLAYER only).
 *
 * Three numbered sections with a progress header (Rule 5): details → pay the
 * deposit (green selection, copy rows, optional InstaPay link; Vodafone Cash is
 * copy-only) → confirm the transfer (required sender phone + screenshot). The
 * main button stays in the sticky footer (Rule 1); pressing it validates and
 * explains what is missing (Rules 3 & 8). Text fields survive leaving the page
 * to pay (sessionStorage draft).
 */
export function PublicBookingRequestSheet({
  isOpen,
  clubSlug,
  courtId,
  courtName,
  dateLabel,
  slot,
  playerBooking,
  defaultName,
  accountPhone,
  onClose,
  onSubmitted,
}: PublicBookingRequestSheetProps) {
  const storageKey = draftStorageKey(clubSlug, courtId, slot)
  const initialDraft = useMemo(() => readDraft(storageKey), [storageKey])
  const [customerName, setCustomerName] = useState(
    initialDraft.customerName ?? defaultName,
  )
  const [notes, setNotes] = useState(initialDraft.notes ?? '')
  const [methodId, setMethodId] = useState<number | null>(() => {
    const draftId = initialDraft.methodId ?? null
    return playerBooking.payment_methods.some((method) => method.id === draftId)
      ? draftId
      : null
  })
  const [senderPhone, setSenderPhone] = useState(initialDraft.senderPhone ?? '')
  const [senderCountry, setSenderCountry] = useState<Country>('EG')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const clientRequestIdRef = useRef(createClientRequestId())

  useEffect(() => {
    const draft: BookingDraft = { customerName, notes, methodId, senderPhone }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(draft))
    } catch {
      // Storage can be full or blocked; the form still works without a draft.
    }
  }, [customerName, methodId, notes, senderPhone, storageKey])

  const selectedMethod =
    playerBooking.payment_methods.find((method) => method.id === methodId) ?? null
  const depositLabel = formatMoneyAmount(playerBooking.deposit_amount, { suffix: 'ج.م' })
  const currentStep = !customerName.trim() ? 1 : selectedMethod ? 3 : 2

  function clearError(field: keyof FieldErrors) {
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSubmitError(null)
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {}
    if (!customerName.trim()) {
      next.customerName = copy.nameRequired
    }
    if (!selectedMethod) {
      next.methodId = copy.methodRequired
    }
    const phoneValidation = validatePhoneNumber(senderPhone, senderCountry, {
      required: true,
    })
    if (!phoneValidation.valid) {
      next.senderPhone =
        phoneValidation.error === 'REQUIRED'
          ? copy.senderPhoneRequired
          : copy.senderPhoneInvalid
    }
    if (!receipt) {
      next.receipt = copy.receiptRequired
    }
    return next
  }

  const missingItems: string[] = []
  if (errors.customerName) missingItems.push(copy.missingName)
  if (errors.methodId) missingItems.push(copy.missingMethod)
  if (errors.senderPhone) missingItems.push(copy.missingSenderPhone)
  if (errors.receipt) missingItems.push(copy.missingReceipt)

  async function handleSubmit(event?: FormEvent) {
    event?.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean) || !selectedMethod || !receipt) {
      return
    }

    const normalizedSender = normalizeSlotyPhoneNumber(senderPhone, senderCountry)
    if (!normalizedSender) {
      setErrors({ senderPhone: copy.senderPhoneInvalid })
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const request = await createPlayerBookingRequest(clubSlug, courtId, {
        clientRequestId: clientRequestIdRef.current,
        startTime: slot.raw.start_time,
        endTime: slot.raw.end_time,
        customerName: customerName.trim(),
        notes: notes.trim(),
        paymentMethodId: selectedMethod.id,
        senderPhone: normalizedSender,
        receiptImage: receipt,
      })
      try {
        sessionStorage.removeItem(storageKey)
      } catch {
        // Ignore storage errors; the request is already sent.
      }
      onSubmitted(request)
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error)
      const senderFieldError = getFirstFieldErrorMessage(fieldErrors, 'sender_phone')
      if (senderFieldError) {
        setErrors((current) => ({ ...current, senderPhone: copy.senderPhoneInvalid }))
      }
      setSubmitError(getPlayerBookingErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const footer = (
    <div className="space-y-2">
      {missingItems.length > 0 ? (
        <p
          className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]"
          role="alert"
        >
          {copy.missingSummary(missingItems)}
        </p>
      ) : submitError ? (
        <p
          className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]"
          role="alert"
        >
          {submitError}
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--sloty-text-muted)]">
          <Clock aria-hidden="true" className="h-4 w-4 shrink-0" />
          {copy.holdNote}
        </p>
      )}
      <AppButton
        disabled={isSubmitting}
        fullWidth
        onClick={() => void handleSubmit()}
        type="button"
      >
        {isSubmitting ? copy.submitting : copy.submit}
      </AppButton>
    </div>
  )

  return (
    <AppSheet
      className="md:max-w-2xl"
      footer={footer}
      isOpen={isOpen}
      onRequestClose={onClose}
      title={copy.sheetTitle}
    >
      <form className="space-y-6 p-5" noValidate onSubmit={(event) => void handleSubmit(event)}>
        <AppProgressSteps currentStep={currentStep} totalSteps={TOTAL_STEPS} />

        {/* Slot summary */}
        <section className="space-y-2 rounded-2xl bg-[var(--sloty-soft-mint)] p-4">
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            {courtName} - {dateLabel}
          </p>
          <SlotTimeRange
            className="text-lg font-black text-[var(--sloty-primary-dark)]"
            endTime={slot.endTime}
            startTime={slot.startTime}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {slot.price ? (
              <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
                {copy.price}{' '}
                <span className="font-black text-[var(--sloty-text-primary)]">
                  {formatMoneyAmount(slot.price, { suffix: 'ج.م' })}
                </span>
              </p>
            ) : (
              <span />
            )}
            <span className="rounded-full bg-[var(--sloty-primary-dark)] px-3 py-1 text-xs font-black text-white">
              {copy.deposit} {depositLabel}
            </span>
          </div>
        </section>

        {/* 1 · Details */}
        <section className="space-y-4">
          <SectionHeader step={1} title={copy.stepDetails} />
          {accountPhone ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
                {copy.phoneLabel}
              </p>
              <p
                className="rounded-2xl bg-[var(--sloty-bg)] px-3 py-3 text-base font-black text-[var(--sloty-text-primary)]"
                dir="ltr"
                style={{ textAlign: 'right' }}
              >
                {formatEgyptLocalPhone(accountPhone)}
              </p>
              <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                {copy.phoneFromAccount}
              </p>
            </div>
          ) : null}
          <div className="space-y-2">
            <label
              className="block text-sm font-bold text-[var(--sloty-text-primary)]"
              htmlFor="player-booking-name"
            >
              {copy.nameLabel}
            </label>
            <input
              aria-invalid={Boolean(errors.customerName)}
              className={`sloty-mobile-safe-input min-h-12 w-full rounded-2xl border bg-white px-3 font-semibold text-[var(--sloty-text-primary)] outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/20 ${
                errors.customerName
                  ? 'border-[var(--sloty-danger)]'
                  : 'border-[var(--sloty-border)] focus:border-[var(--sloty-primary)]'
              }`}
              disabled={isSubmitting}
              id="player-booking-name"
              onChange={(event) => {
                setCustomerName(event.target.value)
                clearError('customerName')
              }}
              placeholder={copy.namePlaceholder}
              value={customerName}
            />
            {errors.customerName ? (
              <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.customerName}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <label
              className="block text-sm font-bold text-[var(--sloty-text-primary)]"
              htmlFor="player-booking-notes"
            >
              {copy.notesLabel}
            </label>
            <textarea
              className="sloty-mobile-safe-input min-h-20 w-full resize-none rounded-2xl border border-[var(--sloty-border)] bg-white px-3 py-2 font-semibold text-[var(--sloty-text-primary)] outline-none focus:border-[var(--sloty-primary)] focus:ring-2 focus:ring-[var(--sloty-primary)]/20"
              disabled={isSubmitting}
              id="player-booking-notes"
              onChange={(event) => setNotes(event.target.value)}
              placeholder={copy.notesPlaceholder}
              value={notes}
            />
          </div>
        </section>

        {/* 2 · Pay the deposit */}
        <section className="space-y-4">
          <SectionHeader step={2} title={copy.stepPay} />
          <p className="text-sm font-bold text-[var(--sloty-text-muted)]">
            {copy.payHelper(depositLabel)}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {playerBooking.payment_methods.map((method) => (
              <SelectableOptionCard
                disabled={isSubmitting}
                icon={<MethodIcon method={method} />}
                isSelected={method.id === methodId}
                key={method.id}
                onSelect={() => {
                  setMethodId(method.id)
                  clearError('methodId')
                }}
                subtitle={
                  method.method_type === 'VODAFONE_CASH' ? copy.methodWalletSubtitle : undefined
                }
                title={
                  method.method_type === 'INSTAPAY' ? copy.methodInstapay : copy.methodWallet
                }
              />
            ))}
          </div>
          {errors.methodId ? (
            <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.methodId}</p>
          ) : null}

          {selectedMethod ? (
            <div className="space-y-3 rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-bg)] p-4">
              <div className="text-center">
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                  {copy.amountToTransfer}
                </p>
                <p className="text-3xl font-black text-[var(--sloty-primary-dark)]">
                  {depositLabel}
                </p>
              </div>
              {selectedMethod.method_type === 'INSTAPAY' && selectedMethod.payment_link ? (
                <>
                  <a
                    className={getAppButtonClassName({ variant: 'outline', fullWidth: true, className: 'gap-2' })}
                    href={selectedMethod.payment_link}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                    {copy.openInstapay}
                  </a>
                  <p className="text-center text-xs font-bold text-[var(--sloty-text-muted)]">
                    {copy.instapayHelper}
                  </p>
                  <p className="text-center text-xs font-bold text-[var(--sloty-text-muted)]">
                    {copy.transferYourself}
                  </p>
                </>
              ) : (
                <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                  {copy.transferTo}
                </p>
              )}
              <div className="space-y-2">
                <CopyValueRow
                  copyValue={toLocalPhoneDigits(selectedMethod.receiver_number)}
                  label={
                    selectedMethod.method_type === 'INSTAPAY'
                      ? copy.instapayNumber
                      : copy.walletNumber
                  }
                  value={formatEgyptLocalPhone(selectedMethod.receiver_number)}
                />
                <CopyValueRow
                  canCopy={false}
                  label={copy.receiverName}
                  value={selectedMethod.receiver_name}
                />
                <CopyValueRow
                  copyValue={toCopyableAmount(playerBooking.deposit_amount)}
                  label={copy.amount}
                  value={toCopyableAmount(playerBooking.deposit_amount)}
                />
              </div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--sloty-text-muted)]">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
                {copy.draftSaved}
              </p>
            </div>
          ) : null}
        </section>

        {/* 3 · Confirm the transfer */}
        <section className="space-y-4">
          <SectionHeader step={3} title={copy.stepConfirm} />
          <div className="space-y-2">
            <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
              {copy.senderPhoneLabel}
            </p>
            <SlotyPhoneNumberInput
              ariaLabel={copy.senderPhoneLabel}
              country={senderCountry}
              disabled={isSubmitting}
              error={Boolean(errors.senderPhone)}
              onChange={(value) => {
                setSenderPhone(value)
                clearError('senderPhone')
              }}
              onCountryChange={setSenderCountry}
              raw
              value={senderPhone}
            />
            {errors.senderPhone ? (
              <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.senderPhone}</p>
            ) : (
              <p className="text-xs font-bold text-[var(--sloty-text-muted)]">
                {copy.senderPhoneHelper}
              </p>
            )}
          </div>
          <ImageUploadField
            disabled={isSubmitting}
            emptyHint={copy.receiptHint}
            emptyTitle={copy.receiptTitle}
            errorMessage={errors.receipt ?? null}
            file={receipt}
            label={copy.receiptLabel}
            onChange={(file) => {
              setReceipt(file)
              clearError('receipt')
            }}
          />
        </section>

        <CallCenterLink prompt={copy.callCenterPrompt} />
      </form>
    </AppSheet>
  )
}
