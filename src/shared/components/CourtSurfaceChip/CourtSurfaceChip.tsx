import { Sprout } from 'lucide-react'
import { courtSurfaceLabels, type CourtSurfaceType } from '../../court/courtSurface'

export interface CourtSurfaceChipProps {
  surface: CourtSurfaceType
  className?: string
}

/** Small mint pill with the pitch grass type («نجيلة طبيعية» / «نجيلة صناعي»). */
export function CourtSurfaceChip({ surface, className = '' }: CourtSurfaceChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-[var(--sloty-soft-mint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sloty-primary-dark)] ${className}`}
    >
      <Sprout aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {courtSurfaceLabels[surface]}
    </span>
  )
}
