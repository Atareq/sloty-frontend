/**
 * Court pitch surface (`Court.surface_type`).
 *
 * Owners set it in court settings; players see it on discovery cards and the
 * Public Schedule. Backend sends `''` (court API) or `null` (public API)
 * while the owner has not set it.
 */
export type CourtSurfaceType = 'NATURAL_GRASS' | 'ARTIFICIAL_GRASS'

export const courtSurfaceTypes: readonly CourtSurfaceType[] = [
  'NATURAL_GRASS',
  'ARTIFICIAL_GRASS',
]

export const courtSurfaceLabels: Record<CourtSurfaceType, string> = {
  NATURAL_GRASS: 'نجيلة طبيعية',
  ARTIFICIAL_GRASS: 'نجيلة صناعي',
}

/** Narrows an untrusted API value to a known surface, else `null`. */
export function parseCourtSurfaceType(value: unknown): CourtSurfaceType | null {
  return value === 'NATURAL_GRASS' || value === 'ARTIFICIAL_GRASS' ? value : null
}
