/**
 * Checks backend money strings without doing broader currency parsing.
 *
 * Missing, empty, invalid, and zero values are treated as not remaining.
 */
export function hasPositiveRemainingAmount(
  value?: string | number | null,
): boolean {
  if (value === null || value === undefined || value === '') {
    return false
  }

  const remaining = Number(value)

  return Number.isFinite(remaining) && remaining > 0
}

/** A known remaining of 0 (or less); a missing value is unknown, not paid. */
export function isFullyPaidAmount(value?: string | number | null): boolean {
  if (value === null || value === undefined || value === '') {
    return false
  }

  const remaining = Number(value)

  return Number.isFinite(remaining) && remaining <= 0
}
