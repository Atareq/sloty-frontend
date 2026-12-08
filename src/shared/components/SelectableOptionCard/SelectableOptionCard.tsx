import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

export interface SelectableOptionCardProps {
  title: string
  subtitle?: string
  icon: ReactNode
  isSelected: boolean
  onSelect: () => void
  disabled?: boolean
}

/**
 * A large selectable option. Selected = Sloty green border + mint tint + check
 * badge — the ONE selection color across the product (DESIGN.md Rule 6).
 * Brand colors are allowed only on the icon.
 */
export function SelectableOptionCard({
  title,
  subtitle,
  icon,
  isSelected,
  onSelect,
  disabled = false,
}: SelectableOptionCardProps) {
  return (
    <button
      aria-pressed={isSelected}
      className={[
        'relative flex min-h-[72px] w-full items-center gap-3 rounded-2xl border-2 px-3 py-2 text-right transition focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30 disabled:cursor-not-allowed disabled:opacity-60',
        isSelected
          ? 'border-[var(--sloty-primary)] bg-[var(--sloty-soft-mint)]'
          : 'border-[var(--sloty-border)] bg-white hover:border-[var(--sloty-primary)]/50',
      ].join(' ')}
      disabled={disabled}
      onClick={onSelect}
      type="button"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sloty-bg)]">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-black text-[var(--sloty-text-primary)]">
          {title}
        </span>
        {subtitle ? (
          <span className="block text-xs font-bold text-[var(--sloty-text-muted)]">
            {subtitle}
          </span>
        ) : null}
      </span>
      {isSelected ? (
        <span
          aria-hidden="true"
          className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--sloty-primary)] text-white"
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      ) : null}
    </button>
  )
}
