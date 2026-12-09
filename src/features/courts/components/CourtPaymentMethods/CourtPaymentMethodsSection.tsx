import { useState } from 'react'
import { Wallet, Zap } from 'lucide-react'
import { AppButton } from '../../../../shared/components/AppButton/AppButton'
import { courtPaymentMethodCopy as copy } from '../../../../shared/copy/appCopy'
import type {
  CourtPaymentMethodDraft,
  CourtPaymentMethodDrafts,
  CourtPaymentMethodType,
} from '../../courts.types'
import { formatEgyptLocalPhone } from '../../../publicSchedule/playerBooking.helpers'
import { CourtPaymentMethodSheet } from './CourtPaymentMethodSheet'
import { courtPaymentMethodTypes } from './courtPaymentMethods.helpers'

function PaymentMethodIcon({ type }: { type: CourtPaymentMethodType }) {
  return type === 'INSTAPAY' ? (
    <Zap aria-hidden="true" className="h-5 w-5 text-[var(--sloty-instapay)]" />
  ) : (
    <Wallet aria-hidden="true" className="h-5 w-5 text-[var(--sloty-wallet)]" />
  )
}

export interface CourtPaymentMethodsSectionProps {
  drafts: CourtPaymentMethodDrafts
  onChange: (type: CourtPaymentMethodType, draft: CourtPaymentMethodDraft | null) => void
  /** True when the saved methods could not be loaded (editing is blocked). */
  loadFailed: boolean
}

/**
 * «طرق دفع العربون»: InstaPay and Vodafone Cash numbers players transfer the
 * deposit to. One row per type; the sheet edits the draft and the court
 * settings page saves it with everything else.
 */
export function CourtPaymentMethodsSection({
  drafts,
  onChange,
  loadFailed,
}: CourtPaymentMethodsSectionProps) {
  const [editingType, setEditingType] = useState<CourtPaymentMethodType | null>(null)

  return (
    <section aria-labelledby="court-payment-methods-title" className="space-y-3">
      <h3
        className="text-sm font-black text-[var(--sloty-text-primary)]"
        id="court-payment-methods-title"
      >
        {copy.sectionTitle}
      </h3>

      {loadFailed ? (
        <p className="rounded-xl bg-[var(--sloty-danger-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-danger)]">
          {copy.loadFailed}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {courtPaymentMethodTypes.map((type) => {
            const draft = drafts[type]
            const label = copy.methodLabels[type]

            return (
              <li
                className="flex items-center gap-3 rounded-2xl border border-[var(--sloty-border)] p-3"
                data-testid={`court-payment-method-${type}`}
                key={type}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--sloty-bg)]">
                  <PaymentMethodIcon type={type} />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-black text-[var(--sloty-text-primary)]">{label}</p>
                  {draft ? (
                    <>
                      <p className="text-sm font-bold text-[var(--sloty-primary-dark)]">
                        <bdi dir="ltr">{formatEgyptLocalPhone(draft.receiver_number)}</bdi>
                      </p>
                      <p className="truncate text-xs font-semibold text-[var(--sloty-text-muted)]">
                        {draft.receiver_name}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-semibold text-[var(--sloty-text-muted)]">
                      {copy.notAdded}
                    </p>
                  )}
                </div>
                <AppButton
                  aria-label={draft ? copy.editTitle(label) : copy.addTitle(label)}
                  className="shrink-0"
                  onClick={() => setEditingType(type)}
                  variant={draft ? 'secondary' : 'outline'}
                >
                  {draft ? copy.edit : copy.add}
                </AppButton>
              </li>
            )
          })}
        </ul>
      )}

      {editingType ? (
        <CourtPaymentMethodSheet
          initial={drafts[editingType]}
          methodType={editingType}
          onApply={(draft) => {
            onChange(editingType, draft)
            setEditingType(null)
          }}
          onClose={() => setEditingType(null)}
          onRemove={() => {
            onChange(editingType, null)
            setEditingType(null)
          }}
        />
      ) : null}
    </section>
  )
}
