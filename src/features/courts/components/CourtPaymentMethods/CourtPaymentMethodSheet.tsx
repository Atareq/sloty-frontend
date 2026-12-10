import { useState } from 'react'
import type { Country } from 'react-phone-number-input'
import { AppButton } from '../../../../shared/components/AppButton/AppButton'
import { AppSheet } from '../../../../shared/components/AppSheet/AppSheet'
import { SlotyPhoneNumberInput } from '../../../../shared/components/PhoneNumberInput/PhoneNumberInput'
import { courtPaymentMethodCopy as copy } from '../../../../shared/copy/appCopy'
import { getPhoneValidationMessage } from '../../../../shared/copy/phoneValidation'
import {
  getCountryFromPhoneNumber,
  normalizeSlotyPhoneNumber,
  validatePhoneNumber,
} from '../../../../shared/validation/phone'
import type {
  CourtPaymentMethodDraft,
  CourtPaymentMethodType,
} from '../../courts.types'

interface FieldErrors {
  number?: string
  name?: string
  link?: string
}

const inputClassName =
  'sloty-mobile-safe-input min-h-12 w-full rounded-2xl border bg-white px-3 font-semibold outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/20'

function fieldBorder(hasError: boolean): string {
  return hasError
    ? 'border-[var(--sloty-danger)]'
    : 'border-[var(--sloty-border)] focus:border-[var(--sloty-primary)]'
}

export interface CourtPaymentMethodSheetProps {
  methodType: CourtPaymentMethodType
  /** Current draft of this type, or `null` when adding it. */
  initial: CourtPaymentMethodDraft | null
  onClose: () => void
  /** Valid values; the page saves them with everything else. */
  onApply: (draft: CourtPaymentMethodDraft) => void
  /** Turn this method off (only shown when it exists). */
  onRemove: () => void
}

/**
 * Add or edit one receiving number (InstaPay or Vodafone Cash).
 *
 * Nothing is sent from here: «تمام» validates and hands the values to the
 * court settings draft, saved by the page's one save button. «إيقاف» sits at
 * the end of the content, far from «تمام» (DESIGN.md Rules 1, 3, 7).
 */
export function CourtPaymentMethodSheet({
  methodType,
  initial,
  onClose,
  onApply,
  onRemove,
}: CourtPaymentMethodSheetProps) {
  const label = copy.methodLabels[methodType]
  const isInstapay = methodType === 'INSTAPAY'
  const [number, setNumber] = useState(initial?.receiver_number ?? '')
  const [country, setCountry] = useState<Country>(
    () => getCountryFromPhoneNumber(initial?.receiver_number) ?? 'EG',
  )
  const [name, setName] = useState(initial?.receiver_name ?? '')
  const [link, setLink] = useState(initial?.payment_link ?? '')
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleApply(): void {
    const next: FieldErrors = {}
    const phone = validatePhoneNumber(number, country, { required: true })
    if (!phone.valid) {
      next.number = getPhoneValidationMessage(phone.error)
    }
    if (!name.trim()) {
      next.name = copy.nameRequired
    }
    if (isInstapay && link.trim() && !link.trim().toLowerCase().startsWith('https://')) {
      next.link = copy.linkInvalid
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      return
    }
    onApply({
      method_type: methodType,
      receiver_number: normalizeSlotyPhoneNumber(number, country) ?? number.trim(),
      receiver_name: name.trim(),
      payment_link: isInstapay ? link.trim() : '',
    })
  }

  const footer = (
    <div className="border-t border-[var(--sloty-border)] bg-white px-5 pb-[max(env(safe-area-inset-bottom,0px),1rem)] pt-3">
      <AppButton fullWidth onClick={handleApply}>
        {copy.apply}
      </AppButton>
    </div>
  )

  return (
    <AppSheet
      footer={footer}
      isOpen
      onRequestClose={onClose}
      title={initial ? copy.editTitle(label) : copy.addTitle(label)}
    >
      <div className="space-y-5 p-5" dir="rtl">
        <div className="space-y-2">
          <p className="text-sm font-bold text-[var(--sloty-text-primary)]">
            {copy.numberLabel(label)}
          </p>
          <SlotyPhoneNumberInput
            ariaLabel={copy.numberLabel(label)}
            country={country}
            error={Boolean(errors.number)}
            onChange={(value) => {
              setNumber(value)
              setErrors((current) => ({ ...current, number: undefined }))
            }}
            onCountryChange={setCountry}
            raw
            value={number}
          />
          {errors.number ? (
            <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.number}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label
            className="block text-sm font-bold text-[var(--sloty-text-primary)]"
            htmlFor="court-payment-method-name"
          >
            {copy.nameLabel}
          </label>
          <input
            aria-invalid={Boolean(errors.name)}
            className={`${inputClassName} ${fieldBorder(Boolean(errors.name))}`}
            id="court-payment-method-name"
            maxLength={120}
            onChange={(event) => {
              setName(event.target.value)
              setErrors((current) => ({ ...current, name: undefined }))
            }}
            placeholder={copy.namePlaceholder}
            value={name}
          />
          {errors.name ? (
            <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.name}</p>
          ) : null}
        </div>

        {isInstapay ? (
          <div className="space-y-2">
            <label
              className="block text-sm font-bold text-[var(--sloty-text-primary)]"
              htmlFor="court-payment-method-link"
            >
              {copy.linkLabel}
            </label>
            <input
              aria-invalid={Boolean(errors.link)}
              className={`${inputClassName} ${fieldBorder(Boolean(errors.link))}`}
              dir="ltr"
              id="court-payment-method-link"
              inputMode="url"
              onChange={(event) => {
                setLink(event.target.value)
                setErrors((current) => ({ ...current, link: undefined }))
              }}
              placeholder="https://ipn.eg/S/…"
              type="url"
              value={link}
            />
            {errors.link ? (
              <p className="text-xs font-bold text-[var(--sloty-danger)]">{errors.link}</p>
            ) : null}
          </div>
        ) : null}

        {initial ? (
          <div className="mt-8 border-t border-[var(--sloty-border)] pt-5">
            <button
              className="min-h-11 rounded-xl px-2 text-sm font-black text-[var(--sloty-danger)] underline-offset-4 hover:underline"
              onClick={onRemove}
              type="button"
            >
              {copy.deactivate(label)}
            </button>
          </div>
        ) : null}
      </div>
    </AppSheet>
  )
}
