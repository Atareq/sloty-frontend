// Navigation state from the login «المتابعة كزائر» button; it creates no session.
export const guestHomeEntryState = { guestHomeEntry: true } as const

export function isGuestHomeEntryState(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as { guestHomeEntry?: unknown }).guestHomeEntry === true
  )
}
