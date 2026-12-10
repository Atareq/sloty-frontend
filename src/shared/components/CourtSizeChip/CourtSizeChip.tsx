import { Users } from 'lucide-react'

export interface CourtSizeChipProps {
  /** Ready label from `getCourtSizeLabel()`, e.g. «خماسي». */
  label: string
  className?: string
}

/** Small mint pill with the court size («خماسي» / «سداسي» / «سباعي»); pairs with `CourtSurfaceChip`. */
export function CourtSizeChip({ label, className = '' }: CourtSizeChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-[var(--sloty-soft-mint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sloty-primary-dark)] ${className}`}
    >
      <Users aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {label}
    </span>
  )
}
