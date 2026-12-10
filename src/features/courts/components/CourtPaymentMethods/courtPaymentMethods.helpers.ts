import type {
  CourtPaymentMethod,
  CourtPaymentMethodCreateInput,
  CourtPaymentMethodDraft,
  CourtPaymentMethodDrafts,
  CourtPaymentMethodType,
} from '../../courts.types'

export const courtPaymentMethodTypes: readonly CourtPaymentMethodType[] = [
  'INSTAPAY',
  'VODAFONE_CASH',
]

/** Drafts that mirror the court's currently active methods. */
export function buildPaymentMethodDrafts(
  methods: CourtPaymentMethod[] | null,
): CourtPaymentMethodDrafts {
  const drafts: CourtPaymentMethodDrafts = { INSTAPAY: null, VODAFONE_CASH: null }
  for (const method of methods ?? []) {
    if (method.is_active) {
      drafts[method.method_type] = {
        method_type: method.method_type,
        receiver_number: method.receiver_number,
        receiver_name: method.receiver_name,
        payment_link: method.payment_link ?? '',
      }
    }
  }
  return drafts
}

function isSameDraft(
  a: CourtPaymentMethodDraft | null,
  b: CourtPaymentMethodDraft | null,
): boolean {
  if (a === null || b === null) {
    return a === b
  }
  return (
    a.receiver_number === b.receiver_number &&
    a.receiver_name === b.receiver_name &&
    a.payment_link === b.payment_link
  )
}

export type PaymentMethodChange =
  | { kind: 'create'; payload: CourtPaymentMethodCreateInput }
  | { kind: 'deactivate'; id: number }

/**
 * API calls that turn the saved methods into the drafts.
 *
 * A changed number is a create (Backend replaces the active one of that type,
 * so old proofs keep their exact number); a removed one is a deactivate.
 */
export function getPaymentMethodChanges(
  saved: CourtPaymentMethod[] | null,
  drafts: CourtPaymentMethodDrafts,
): PaymentMethodChange[] {
  const savedDrafts = buildPaymentMethodDrafts(saved)
  const changes: PaymentMethodChange[] = []

  for (const type of courtPaymentMethodTypes) {
    const draft = drafts[type]
    if (isSameDraft(savedDrafts[type], draft)) {
      continue
    }
    if (draft) {
      changes.push({ kind: 'create', payload: draft })
    } else {
      const active = (saved ?? []).find(
        (method) => method.is_active && method.method_type === type,
      )
      if (active) {
        changes.push({ kind: 'deactivate', id: active.id })
      }
    }
  }
  return changes
}
