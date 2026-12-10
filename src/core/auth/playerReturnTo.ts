/**
 * Where a player returns after signing up or logging in.
 *
 * Only internal player destinations are accepted (the public court schedule
 * and the player's own requests), so a crafted `state` can never redirect to
 * staff pages or external URLs.
 */
export interface PlayerReturnState {
  returnTo: string
}

const ALLOWED_RETURN_PREFIXES = ['/public/', '/my-bookings'] as const

export function isSafePlayerReturnPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    ALLOWED_RETURN_PREFIXES.some((prefix) => value.startsWith(prefix))
  )
}

export function buildPlayerReturnState(returnTo: string): PlayerReturnState {
  return { returnTo }
}

export function getPlayerReturnTo(state: unknown): string | null {
  if (!state || typeof state !== 'object') {
    return null
  }

  const returnTo = (state as Partial<PlayerReturnState>).returnTo
  return isSafePlayerReturnPath(returnTo) ? returnTo : null
}
