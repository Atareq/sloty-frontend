import { useId, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export interface AppCollapsibleSectionProps {
  title: string
  isOpen: boolean
  onToggle: () => void
  children: ReactNode
  /** Red dot + red title: something inside needs fixing. */
  hasError?: boolean
  /** Small amber dot: something inside changed and is not saved yet. */
  hasChanges?: boolean
  /** Optional id for scrolling to the section. */
  id?: string
}

/**
 * Settings card that shows only its title until opened.
 *
 * The whole header (title + arrow) toggles it. The content stays mounted
 * while closed (`hidden`), so unsaved edits inside are kept when the owner
 * closes and reopens a section.
 */
export function AppCollapsibleSection({
  title,
  isOpen,
  onToggle,
  children,
  hasError = false,
  hasChanges = false,
  id,
}: AppCollapsibleSectionProps) {
  const contentId = useId()

  return (
    <section
      className="overflow-hidden rounded-2xl border border-[var(--sloty-border)] bg-[var(--sloty-surface)] shadow-[var(--sloty-shadow)]"
      dir="rtl"
      id={id}
    >
      <h2>
        <button
          aria-controls={contentId}
          aria-expanded={isOpen}
          className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-right transition hover:bg-[var(--sloty-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--sloty-primary)] md:px-5"
          onClick={onToggle}
          type="button"
        >
          <span
            className={`flex-1 text-base font-black ${
              hasError ? 'text-[var(--sloty-danger)]' : 'text-[var(--sloty-text-primary)]'
            }`}
          >
            {title}
          </span>
          {hasError ? (
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--sloty-danger)]" />
          ) : hasChanges ? (
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[var(--sloty-hold)]" />
          ) : null}
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-[var(--sloty-text-muted)] transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </h2>
      <div
        className="space-y-5 border-t border-[var(--sloty-border)] px-4 py-5 md:px-5"
        hidden={!isOpen}
        id={contentId}
      >
        {children}
      </div>
    </section>
  )
}
