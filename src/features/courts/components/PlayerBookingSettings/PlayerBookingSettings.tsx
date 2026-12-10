import { AlertTriangle, CheckCircle2, CirclePause } from 'lucide-react'
import { courtSettingsCopy as copy } from '../../../../shared/copy/appCopy'
import type { CourtPaymentMethodDrafts } from '../../courts.types'

export interface PlayerBookingSettingsProps {
  /** Current (unsaved) value of `Court.player_booking_enabled`. */
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  /** Only Admin/Owner can switch it (Backend enforces it too). */
  disabled: boolean
  /** Current deposit input; player booking needs a deposit above zero. */
  minimumDeposit: string
  /** Current receiving-number drafts; at least one is needed. */
  paymentMethods: CourtPaymentMethodDrafts
}

/**
 * «اللاعبين يحجزوا أونلاين» switch in the court «الحجز والدفع» section.
 *
 * Saved with the rest of the page. The green line shows only when players can
 * really book (switch on, deposit above zero, one receiving number), matching
 * Backend `court_accepts_player_bookings`; otherwise it says what is missing.
 */
export function PlayerBookingSettings({
  enabled,
  onEnabledChange,
  disabled,
  minimumDeposit,
  paymentMethods,
}: PlayerBookingSettingsProps) {
  const hasDeposit = Number(minimumDeposit) > 0
  const hasMethod = Object.values(paymentMethods).some((draft) => draft !== null)
  const isReady = enabled && hasDeposit && hasMethod

  return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold text-[var(--sloty-text-primary)]">
        <input
          checked={enabled}
          className="h-5 w-5 shrink-0 accent-[var(--sloty-primary)]"
          disabled={disabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
          type="checkbox"
        />
        {copy.playerBookingToggle}
      </label>

      {!enabled ? (
        <p className="flex items-start gap-2 rounded-xl bg-[var(--sloty-bg)] px-3 py-2 text-sm font-bold text-[var(--sloty-text-muted)]">
          <CirclePause aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {copy.playerBookingOff}
        </p>
      ) : isReady ? (
        <p className="flex items-start gap-2 rounded-xl bg-[var(--sloty-success-soft)] px-3 py-2 text-sm font-bold text-[var(--sloty-success)]">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {copy.playerBookingReady}
        </p>
      ) : (
        <p className="flex items-start gap-2 rounded-xl bg-[var(--sloty-hold-soft)] px-3 py-2 text-sm font-bold text-amber-900">
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          {hasMethod ? copy.playerBookingNoDeposit : copy.playerBookingNoMethod}
        </p>
      )}
    </div>
  )
}
