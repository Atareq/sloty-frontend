import { Phone } from 'lucide-react'
import { slotyCallCenter } from '../../config/contact'

const CALL_CENTER_LABEL = 'كلّم خدمة العملاء'

/**
 * Round green call button that dials Sloty's call center.
 *
 * Sits next to «تسجيل الخروج» at the bottom of every menu (player burger,
 * staff/owner burger, desktop sidebar). It dials and never prints the number;
 * the accessible name is «كلّم خدمة العملاء».
 */
export function CallCenterIconLink() {
  return (
    <a
      aria-label={CALL_CENTER_LABEL}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sloty-primary)] text-white shadow-sm transition hover:bg-[var(--sloty-primary-dark)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sloty-primary)]"
      href={slotyCallCenter.href}
      title={CALL_CENTER_LABEL}
    >
      <Phone aria-hidden="true" className="h-5 w-5" />
    </a>
  )
}
