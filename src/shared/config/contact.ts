/**
 * Canonical, product-approved Sloty contact details.
 *
 * One phone number for everything: the call center. Player support links
 * (`CallCenterLink`, the player menu call button) and the About page
 * «اتصل بنا» all dial it. «راسلنا» opens mail to the product email. Never
 * hardcode these values in pages or components.
 *
 * Approval: the call center number was provided by the product owner on
 * 2026-12-05 (player self-booking, no OTP: support resolves phone ownership
 * issues), and on the same day the owner asked the About «اتصل بنا» to dial
 * it too. The email was approved on 2026-10-06.
 */
export const slotyCallCenter = {
  /** E.164 for `tel:`. Product rule: dial it, never print it in the UI. */
  phone: '+201035740749',
  href: 'tel:+201035740749',
} as const

export const slotyContact = {
  phone: slotyCallCenter.phone,
  email: 'tarekahmad8509@gmail.com',
} as const

/** Semantic `tel:` / `mailto:` hrefs; the browser picks the right app. */
export const slotyContactLinks = {
  phone: slotyCallCenter.href,
  email: `mailto:${slotyContact.email}`,
} as const
