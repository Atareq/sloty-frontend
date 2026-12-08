import { Headset, Phone } from 'lucide-react'
import { slotyCallCenter } from '../../config/contact'

export interface CallCenterLinkProps {
  /** Short lead-in that tells the player when to call. */
  prompt?: string
  className?: string
}

/**
 * Player call-center row: one tap opens the phone dialer with Sloty support.
 *
 * The number itself is never printed: the `tel:` link hands it to the dialer.
 * Used on sign-up, login, the booking request sheet, the success state and the
 * player's requests page (no OTP — support resolves phone/account issues).
 */
export function CallCenterLink({
  prompt = 'محتاج مساعدة؟',
  className = '',
}: CallCenterLinkProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--sloty-bg)] px-3 py-2.5 text-sm ${className}`}
    >
      <Headset
        aria-hidden="true"
        className="h-5 w-5 shrink-0 text-[var(--sloty-text-muted)]"
      />
      <span className="font-semibold text-[var(--sloty-text-muted)]">{prompt}</span>
      <a
        className="inline-flex min-h-11 items-center gap-1.5 font-black text-[var(--sloty-primary)] underline-offset-4 hover:underline"
        href={slotyCallCenter.href}
      >
        <Phone aria-hidden="true" className="h-4 w-4" />
        <span>كلّم خدمة العملاء</span>
      </a>
    </div>
  )
}
