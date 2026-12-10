export interface CourtImagePlaceholderProps {
  className?: string
}

/**
 * Branded stand-in for a Court without a photo: the Sloty green pitch surface
 * with the wordmark, instead of a "broken image" icon. Decorative only.
 */
export function CourtImagePlaceholder({ className = '' }: CourtImagePlaceholderProps) {
  return (
    <div
      aria-hidden="true"
      className={`sloty-green-surface flex h-full w-full items-center justify-center ${className}`}
      data-testid="discovery-court-image-placeholder"
    >
      <span className="text-base font-black tracking-wide text-white/90">Sloty</span>
    </div>
  )
}
