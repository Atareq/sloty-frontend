import { Check, Copy } from 'lucide-react'
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard'

export interface CopyValueRowProps {
  label: string
  /** The value shown (LTR). */
  value: string
  /** What gets copied; defaults to `value`. */
  copyValue?: string
  /** Rows like a receiver name are shown without a copy button. */
  canCopy?: boolean
}

/**
 * One copyable value (number, amount): muted label on the right, LTR value,
 * and a small «نسخ» button on the left that turns into «✓ تم النسخ».
 */
export function CopyValueRow({
  label,
  value,
  copyValue = value,
  canCopy = true,
}: CopyValueRowProps) {
  const { copy, isCopied } = useCopyToClipboard()

  return (
    <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-white px-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-bold text-[var(--sloty-text-muted)]">{label}</p>
        <p
          className="truncate text-base font-black text-[var(--sloty-text-primary)]"
          dir="ltr"
          style={{ textAlign: 'right' }}
        >
          {value}
        </p>
      </div>
      {canCopy ? (
        <button
          aria-label={`نسخ ${label}`}
          className={[
            'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30',
            isCopied
              ? 'border-transparent bg-[var(--sloty-success)] text-white'
              : 'border-[var(--sloty-border)] bg-white text-[var(--sloty-text-primary)] hover:border-[var(--sloty-primary)]',
          ].join(' ')}
          onClick={() => void copy(copyValue)}
          type="button"
        >
          {isCopied ? (
            <>
              <Check aria-hidden="true" className="h-4 w-4" />
              تم النسخ
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="h-4 w-4" />
              نسخ
            </>
          )}
        </button>
      ) : null}
    </div>
  )
}
