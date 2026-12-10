/**
 * Court size from `Court.players_count` (total players on the pitch).
 *
 * Owners pick it in court settings; players see it on discovery cards and the
 * Public Schedule. The three standard sizes have names; any other count the
 * Backend allows (1–100) reads as «N لاعب».
 */
export interface CourtSizeOption {
  value: number
  label: string
}

export const courtSizeOptions: readonly CourtSizeOption[] = [
  { value: 10, label: 'خماسي' },
  { value: 12, label: 'سداسي' },
  { value: 14, label: 'سباعي' },
]

/** Label for a non-standard players count, e.g. «16 لاعب». */
export function formatCustomCourtSize(playersCount: number): string {
  return `${playersCount} لاعب`
}

/** Size label for an untrusted API value, or `null` when it is not a positive integer. */
export function getCourtSizeLabel(playersCount: unknown): string | null {
  if (
    typeof playersCount !== 'number' ||
    !Number.isInteger(playersCount) ||
    playersCount < 1
  ) {
    return null
  }

  return (
    courtSizeOptions.find((option) => option.value === playersCount)?.label ??
    formatCustomCourtSize(playersCount)
  )
}
